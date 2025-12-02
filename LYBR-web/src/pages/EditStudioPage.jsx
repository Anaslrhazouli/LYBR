import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import StudioForm from '../components/StudioForm'
import { apiClient } from '../lib/apiClient'

function EditStudioPage() {
  const { studioId } = useParams()
  const { t } = useTranslation()

  const { data: studio, isLoading, error } = useQuery({
    queryKey: ['studio', studioId],
    queryFn: () => apiClient.get(`/studios/${studioId}`).then(res => res.data),
    enabled: !!studioId,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin h-10 w-10 text-primary" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-muted font-display">{t('studio.loadingStudio')}</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="font-display text-2xl text-dark mb-2">{t('studio.errorLoadingStudio')}</h2>
          <p className="text-muted">{error.message || t('common.somethingWentWrong')}</p>
        </div>
      </div>
    )
  }

  if (!studio) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="font-display text-2xl text-dark mb-2">{t('studio.notFound')}</h2>
          <p className="text-muted">{t('studio.notExist')}</p>
        </div>
      </div>
    )
  }

  return <StudioForm studio={studio} isEdit />
}

export default EditStudioPage
