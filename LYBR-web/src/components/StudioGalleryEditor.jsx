import { useRef } from 'react';
import { Button, Alert } from './ui';
import { Trash, Spinner } from './icons';
import { useStudioImageDelete, useStudioImageUpload } from '../hooks/useStudioImageUpload';

function StudioGalleryEditor({
  studioId,
  images,
  onChange,
  pendingFiles = [],
  onPendingFilesChange,
  feedback,
  setFeedback,
}) {
  const fileInputRef = useRef(null);
  const uploadMutation = useStudioImageUpload();
  const deleteMutation = useStudioImageDelete();

  const handlePickImage = () => {
    fileInputRef.current?.click();
  };

  const handleUploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!studioId) {
      const queued = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      };
      onPendingFilesChange?.([...pendingFiles, queued]);
      setFeedback?.({
        type: 'success',
        message: 'Image queued. It will upload when you save the studio.',
      });
      return;
    }

    try {
      setFeedback?.(null);
      const imageUrl = await uploadMutation.mutateAsync({ file, studioId });
      onChange([...images, imageUrl]);
      setFeedback?.({
        type: 'success',
        message: 'Image uploaded. Save changes to persist in database.',
      });
    } catch (error) {
      setFeedback?.({
        type: 'error',
        message: error.message || 'Upload failed',
      });
    }
  };

  const handleRemove = async (imageUrl) => {
    onChange(images.filter((currentUrl) => currentUrl !== imageUrl));

    try {
      await deleteMutation.mutateAsync({ imageUrl });
    } catch {
      // Keep UI responsive even if delete in storage fails.
    }
  };

  const handleRemovePending = (fileId) => {
    const target = pendingFiles.find((item) => item.id === fileId);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onPendingFilesChange?.(pendingFiles.filter((item) => item.id !== fileId));
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadImage}
        className="hidden"
      />

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={handlePickImage}
          disabled={uploadMutation.isPending}
        >
          {uploadMutation.isPending ? (
            <>
              <Spinner className="w-4 h-4 mr-2" /> Uploading...
            </>
          ) : (
            'Add image'
          )}
        </Button>
        <p className="text-xs text-muted">
          {studioId
            ? 'Uploads directly to Supabase bucket for this studio'
            : 'Queue images now, upload automatically when saving studio'}
        </p>
      </div>

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'error'}>{feedback.message}</Alert>
      )}

      {images.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {images.map((imageUrl) => (
            <article key={imageUrl} className="relative rounded-2xl overflow-hidden border border-dark/10">
              <img src={imageUrl} alt="Studio" className="w-full h-32 object-cover" />
              <div className="absolute inset-x-0 bottom-0 p-2 bg-black/40">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  className="rounded-lg normal-case tracking-normal w-full"
                  onClick={() => handleRemove(imageUrl)}
                >
                  <Trash className="w-3 h-3 mr-2" />
                  Remove
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {pendingFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-muted">Queued uploads</p>
          <div className="grid gap-4 md:grid-cols-3">
            {pendingFiles.map((item) => (
              <article key={item.id} className="relative rounded-2xl overflow-hidden border border-dark/10">
                <img src={item.previewUrl} alt="Queued" className="w-full h-32 object-cover" />
                <div className="absolute inset-x-0 bottom-0 p-2 bg-black/40">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    className="rounded-lg normal-case tracking-normal w-full"
                    onClick={() => handleRemovePending(item.id)}
                  >
                    <Trash className="w-3 h-3 mr-2" />
                    Remove
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default StudioGalleryEditor;
