import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button, Input, Textarea, Alert, Card } from './ui'
import { Lightbulb, CheckCircle, Spinner } from './icons'
import EquipmentSelector from './EquipmentSelector'
import StudioGalleryEditor from './StudioGalleryEditor'
import { apiClient } from '../lib/apiClient'
import { useStudioImageUpload } from '../hooks/useStudioImageUpload'

/**
 * StudioForm - Reusable form for creating and editing studios
 * @param {Object} props
 * @param {Object} [props.studio] - Existing studio data for edit mode
 * @param {boolean} [props.isEdit] - Whether this is edit mode
 */
function StudioForm({ studio = null, isEdit = false }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    priceHour: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  })
  const [imageUrls, setImageUrls] = useState([])
  const [pendingFiles, setPendingFiles] = useState([])
  const [equipment, setEquipment] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [galleryFeedback, setGalleryFeedback] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  // Populate form when studio data is provided (edit mode)
  useEffect(() => {
    if (studio) {
      const address = studio.address || {}
      const location = studio.location || {}
      
      setFormData({
        name: studio.name || '',
        description: studio.description || '',
        priceHour: studio.priceHour?.toString() || '',
        street: address.street || '',
        city: address.city || '',
        state: address.state || '',
        zipCode: address.zipCode || address.zip || '',
        country: address.country || '',
      })
      setImageUrls(studio.images || [])
      
      // Map equipments to selector format
      if (studio.equipments?.length) {
        setEquipment(studio.equipments.map(e => ({
          id: e.id,
          name: e.name,
          category: e.category,
          quantity: e.quantity
        })))
      }
    }
  }, [studio])

  const createMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/studios', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studios'] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: (payload) => apiClient.put(`/studios/${studio.id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studios'] })
      queryClient.invalidateQueries({ queryKey: ['studio', studio.id] })
    },
  })

  const uploadImageMutation = useStudioImageUpload()

  const syncImagesMutation = useMutation({
    mutationFn: ({ studioId, images }) => apiClient.patch(`/studios/${studioId}/images`, { images }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['studio', variables.studioId] })
      queryClient.invalidateQueries({ queryKey: ['studios'] })
    },
  })

  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    uploadImageMutation.isPending ||
    syncImagesMutation.isPending

  const validate = () => {
    const errors = {}
    if (!formData.name.trim()) errors.name = t('studioForm.nameRequired')
    if (!formData.priceHour || parseFloat(formData.priceHour) <= 0) errors.priceHour = t('studioForm.priceRequired')
    if (!formData.street.trim()) errors.street = t('studioForm.streetRequired')
    if (!formData.city.trim()) errors.city = t('studioForm.cityRequired')
    if (equipment.length < 1) errors.equipment = t('studioForm.equipmentRequired')
    return errors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    const errors = validate()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      const firstKey = Object.keys(errors)[0]
      const el = firstKey === 'equipment'
        ? document.querySelector('[data-field="equipment"]')
        : document.querySelector(`[name="${firstKey}"]`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        if (el.focus) el.focus()
      }
      return
    }
    setFieldErrors({})

    const studioData = {
      name: formData.name,
      description: formData.description,
      priceHour: parseFloat(formData.priceHour),
      address: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        zipCode: formData.zipCode,
        country: formData.country
      },
      images: isEdit ? imageUrls : [],
      equipments: equipment.map(e => ({
        name: e.name,
        category: e.category,
        quantity: e.quantity
      }))
    }

    // Auto-geocode address to get coordinates for map pins
    const addressString = [formData.street, formData.city, formData.zipCode, formData.country].filter(Boolean).join(', ')
    if (addressString) {
      try {
        const geoRes = await fetch(
          `https://api.maptiler.com/geocoding/${encodeURIComponent(addressString)}.json?key=Y8BfEmShFf2LuO7I1ik5&limit=1&country=fr&types=address`
        )
        const geoData = await geoRes.json()
        if (geoData.features?.length > 0) {
          const [lng, lat] = geoData.features[0].geometry.coordinates
          studioData.location = { lat, lng, address: addressString }
        }
      } catch {
        // Geocoding failed silently — studio still created without map pin
      }
    }

    try {
      let createdStudioId = null

      if (isEdit) {
        await updateMutation.mutateAsync(studioData)
      } else {
        const created = await createMutation.mutateAsync(studioData)
        createdStudioId = created?.data?.id ?? created?.id

        if (!createdStudioId) {
          throw new Error('Studio created but id was not returned')
        }

        const uploadedUrls = []
        for (const item of pendingFiles) {
          const uploadedUrl = await uploadImageMutation.mutateAsync({
            file: item.file,
            studioId: createdStudioId,
          })
          uploadedUrls.push(uploadedUrl)
          if (item.previewUrl) {
            URL.revokeObjectURL(item.previewUrl)
          }
        }

        const finalImages = [...imageUrls, ...uploadedUrls]
        if (finalImages.length > 0) {
          await syncImagesMutation.mutateAsync({
            studioId: createdStudioId,
            images: finalImages,
          })
        }

        setPendingFiles([])
      }

      setSuccess(true)

      if (isEdit) {
        setTimeout(() => {
          navigate(`/studios/${studio.id}`)
        }, 1500)
      } else {
        // Redirect to the newly created studio page
        setTimeout(() => {
          navigate(`/studios/${createdStudioId}`)
        }, 1500)
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || t('studioForm.failedTo', { action: isEdit ? t('common.update').toLowerCase() : t('common.create').toLowerCase() }))
    }
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    if (fieldErrors[e.target.name]) {
      setFieldErrors((prev) => ({ ...prev, [e.target.name]: undefined }))
    }
  }

  const handleEquipmentChange = (val) => {
    setEquipment(val)
    if (fieldErrors.equipment) {
      setFieldErrors((prev) => ({ ...prev, equipment: undefined }))
    }
  }

  // Section header component
  const SectionHeader = ({ number, title }) => (
    <div className="flex items-center gap-4 pb-4 border-b border-dark/10">
      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-white text-sm font-bold font-display">
        {number}
      </span>
      <h3 className="font-display text-xl text-dark">{title}</h3>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto animate-fade-up">
      {/* Page Header */}
      <div className="mb-10">
        <span className="text-xs font-display uppercase tracking-widest text-primary font-semibold">
          {t('studioForm.hostDashboard')}
        </span>
        <h1 className="font-display text-4xl md:text-5xl text-dark mt-2">
          {isEdit ? t('studioForm.editStudio') : t('studioForm.createNewStudio')}
        </h1>
        <p className="text-muted mt-3 max-w-lg">
          {isEdit 
            ? t('studioForm.editDescription')
            : t('studioForm.createDescription')
          }
        </p>
      </div>

      <Card className="overflow-visible">
        <Card.Body className="p-8 md:p-10">
          <form onSubmit={handleSubmit} className="space-y-10">
            {/* Basic Information */}
            <section className="space-y-6">
              <SectionHeader number="1" title={t('studioForm.basicInfo')} />
              
              <Input
                label={t('studioForm.studioName')}
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                error={fieldErrors.name}
                placeholder={t('studioForm.studioNamePlaceholder')}
              />

              <Textarea
                label={t('studioForm.description')}
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder={t('studioForm.descriptionPlaceholder')}
                rows={4}
              />

              <div className="max-w-xs">
                <Input
                  label={t('studioForm.pricePerHour')}
                  name="priceHour"
                  type="number"
                  step="0.01"
                  value={formData.priceHour}
                  onChange={handleChange}
                  error={fieldErrors.priceHour}
                  placeholder="60"
                />
                <p className="text-xs text-muted mt-1.5 ml-1">{t('studioForm.eurPerHour')}</p>
              </div>
            </section>

            {/* Address */}
            <section className="space-y-6">
              <SectionHeader number="2" title={t('studioForm.address')} />
              
              <Input
                label={t('studioForm.street')}
                name="street"
                type="text"
                value={formData.street}
                onChange={handleChange}
                error={fieldErrors.street}
                placeholder={t('studioForm.streetPlaceholder')}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input
                  label={t('studioForm.city')}
                  name="city"
                  type="text"
                  value={formData.city}
                  onChange={handleChange}
                  error={fieldErrors.city}
                  placeholder={t('studioForm.cityPlaceholder')}
                />

                <Input
                  label={t('studioForm.state')}
                  name="state"
                  type="text"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder={t('studioForm.statePlaceholder')}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input
                  label={t('studioForm.zipCode')}
                  name="zipCode"
                  type="text"
                  value={formData.zipCode}
                  onChange={handleChange}
                  placeholder="90210"
                />

                <Input
                  label={t('studioForm.country')}
                  name="country"
                  type="text"
                  value={formData.country}
                  onChange={handleChange}
                  placeholder={t('studioForm.countryPlaceholder')}
                />
              </div>
            </section>

            {/* Images */}
            <section className="space-y-6">
              <SectionHeader number="3" title={t('studioForm.images')} />

              <StudioGalleryEditor
                studioId={isEdit ? studio?.id : undefined}
                images={imageUrls}
                onChange={setImageUrls}
                pendingFiles={pendingFiles}
                onPendingFilesChange={setPendingFiles}
                feedback={galleryFeedback}
                setFeedback={setGalleryFeedback}
              />
            </section>

            {/* Equipment */}
            <section className="space-y-6">
              <SectionHeader number="4" title={t('studioForm.equipmentAmenities')} />
              <p className="text-sm text-muted -mt-2">{t('studioForm.equipmentDescription')}</p>
              
              <div data-field="equipment">
                <EquipmentSelector
                  selected={equipment}
                  onChange={handleEquipmentChange}
                />
              </div>
              {fieldErrors.equipment && (
                <span className="text-xs text-coral -mt-4">{fieldErrors.equipment}</span>
              )}
            </section>

            {/* Feedback */}
            {error && <Alert variant="error">{error}</Alert>}
            {success && (
              <Alert variant="success">
                {isEdit 
                  ? t('studioForm.updateSuccess')
                  : t('studioForm.createSuccess')
                }
              </Alert>
            )}

            {/* Submit */}
            <div className="pt-4 flex gap-4">
              {isEdit && (
                <Button 
                  type="button" 
                  variant="secondary"
                  className="flex-1 text-base py-4"
                  onClick={() => navigate(`/studios/${studio.id}`)}
                >
                  {t('common.cancel')}
                </Button>
              )}
              <Button 
                type="submit" 
                variant="primary"
                className={`${isEdit ? 'flex-1' : 'w-full'} text-base py-4`}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Spinner className="h-5 w-5" />
                    {isEdit ? t('studioForm.updating') : t('studioForm.creating')}
                  </span>
                ) : (
                  isEdit ? t('studioForm.saveChanges') : t('studioForm.createStudio')
                )}
              </Button>
            </div>
          </form>
        </Card.Body>
      </Card>

      {/* Tips Card */}
      <Card className="mt-8 border-primary/20 bg-primary/5">
        <Card.Body className="p-6">
          <h4 className="font-display font-semibold text-dark text-sm uppercase tracking-wider mb-3 flex items-center gap-2">
            <Lightbulb className="text-primary" /> {t('studioForm.tipsTitle')}
          </h4>
          <ul className="space-y-2 text-sm text-muted">
            <li className="flex items-start gap-2">
              <CheckCircle className="text-primary mt-0.5" />
              {t('studioForm.tip1')}
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="text-primary mt-0.5" />
              {t('studioForm.tip2')}
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="text-primary mt-0.5" />
              {t('studioForm.tip3')}
            </li>
          </ul>
        </Card.Body>
      </Card>
    </div>
  )
}

export default StudioForm
