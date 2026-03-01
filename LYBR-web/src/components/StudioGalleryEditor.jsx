import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from './ui';
import { Camera, Trash, Spinner, Plus } from './icons';
import { useStudioImageDelete, useStudioImageUpload } from '../hooks/useStudioImageUpload';

const MAX_IMAGES = 15;

function StudioGalleryEditor({
  studioId,
  images,
  onChange,
  pendingFiles = [],
  onPendingFilesChange,
  feedback,
  setFeedback,
}) {
  const { t } = useTranslation();
  const fileInputRef = useRef(null);
  const uploadMutation = useStudioImageUpload();
  const deleteMutation = useStudioImageDelete();

  const allImages = [
    ...images.map((url) => ({ type: 'uploaded', id: url, src: url })),
    ...pendingFiles.map((item) => ({ type: 'pending', id: item.id, src: item.previewUrl })),
  ];

  const handlePickImage = () => {
    fileInputRef.current?.click();
  };

  const handleUploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!studioId) {
      const queued = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      };
      onPendingFilesChange?.([...pendingFiles, queued]);
      return;
    }

    try {
      setFeedback?.(null);
      const imageUrl = await uploadMutation.mutateAsync({ file, studioId });
      onChange([...images, imageUrl]);
      setFeedback?.({ type: 'success', message: t('studioGallery.uploadSuccess') });
    } catch (error) {
      setFeedback?.({ type: 'error', message: error.message || t('studioGallery.uploadFailed') });
    }
  };

  const handleRemove = async (imageUrl) => {
    onChange(images.filter((url) => url !== imageUrl));
    try {
      await deleteMutation.mutateAsync({ imageUrl });
    } catch {
      // Keep UI responsive even if storage delete fails
    }
  };

  const handleRemovePending = (fileId) => {
    const target = pendingFiles.find((item) => item.id === fileId);
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    onPendingFilesChange?.(pendingFiles.filter((item) => item.id !== fileId));
  };

  const canAddMore = allImages.length < MAX_IMAGES;

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadImage}
        className="hidden"
      />

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'error'}>
          {feedback.message}
        </Alert>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {allImages.map((img, index) => (
          <div
            key={img.id}
            className={`group relative rounded-2xl overflow-hidden aspect-4/3 bg-dark/5 cursor-pointer ${
              index === 0 && allImages.length > 1 ? 'sm:col-span-2 sm:row-span-2' : ''
            }`}
          >
            {/* Image with hover zoom */}
            <img
              src={img.src}
              alt={`Studio ${index + 1}`}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />

            {/* Bottom gradient — always visible for readability */}
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />

            {/* Image number */}
            <span className="absolute bottom-2 left-2.5 text-[11px] font-semibold text-white/80">
              {index + 1}
            </span>

            {/* Cover badge on first image — glass style */}
            {index === 0 && (
              <span className="absolute top-2.5 right-2.5 text-[10px] font-bold uppercase tracking-wider bg-white/85 backdrop-blur-sm text-dark px-2.5 py-1 rounded-full shadow-sm">
                {t('studioGallery.cover')}
              </span>
            )}

            {/* Hover overlay with delete */}
            <div className="absolute inset-0 bg-dark/0 group-hover:bg-dark/30 transition-all duration-300 flex items-center justify-center">
              <button
                type="button"
                onClick={() =>
                  img.type === 'uploaded'
                    ? handleRemove(img.id)
                    : handleRemovePending(img.id)
                }
                className="w-10 h-10 rounded-full bg-white text-coral flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 scale-75 group-hover:scale-100 shadow-lg hover:bg-coral hover:text-white"
              >
                <Trash className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {/* Add image tile */}
        {canAddMore && (
          <button
            type="button"
            onClick={handlePickImage}
            disabled={uploadMutation.isPending}
            className={`group/add flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-dark/12 aspect-4/3 transition-all duration-200 hover:border-coral hover:bg-coral/5 hover:scale-[1.02] active:scale-[0.98] ${
              allImages.length === 0 ? 'sm:col-span-2 sm:row-span-2' : ''
            }`}
          >
            {uploadMutation.isPending ? (
              <Spinner className="w-7 h-7 text-coral animate-spin" />
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-coral/10 flex items-center justify-center transition-colors group-hover/add:bg-coral/20">
                  {allImages.length === 0 ? (
                    <Camera className="w-5.5 h-5.5 text-coral" />
                  ) : (
                    <Plus className="w-5 h-5 text-coral" />
                  )}
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-dark">
                    {allImages.length === 0
                      ? t('studioGallery.addFirstImage')
                      : t('studioGallery.addImage')}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    {t('studioGallery.formats')}
                  </p>
                </div>
              </>
            )}
          </button>
        )}
      </div>

      {allImages.length > 0 && (
        <p className="text-xs text-muted">
          {allImages.length} {allImages.length === 1 ? 'photo' : 'photos'}
        </p>
      )}
    </div>
  );
}

export default StudioGalleryEditor;
