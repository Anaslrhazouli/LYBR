import { useMutation } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';

const STUDIOS_BUCKET = import.meta.env.VITE_SUPABASE_STUDIOS_BUCKET ?? 'studios';

const readImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Invalid image file'));
      image.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Unable to read image file'));
    reader.readAsDataURL(file);
  });

const compressImage = async (file) => {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select an image file');
  }

  const image = await readImage(file);
  const maxSize = 1600;
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to process image');
  }

  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.84);
  });

  if (!blob) {
    throw new Error('Image compression failed');
  }

  return blob;
};

const toObjectPathFromPublicUrl = (publicUrl) => {
  const marker = `/storage/v1/object/public/${STUDIOS_BUCKET}/`;
  const markerIndex = publicUrl.indexOf(marker);
  if (markerIndex < 0) {
    return null;
  }

  return publicUrl.slice(markerIndex + marker.length).replace(/^\/+/, '');
};

export const useStudioImageUpload = () =>
  useMutation({
    mutationFn: async ({ file, studioId }) => {
      if (!studioId) {
        throw new Error('Missing studio id');
      }

      const compressed = await compressImage(file);
      const objectPath = `public/${studioId}/img-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from(STUDIOS_BUCKET)
        .upload(objectPath, compressed, {
          contentType: 'image/jpeg',
          upsert: false,
          cacheControl: '3600',
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data } = supabase.storage.from(STUDIOS_BUCKET).getPublicUrl(objectPath);
      if (!data?.publicUrl) {
        throw new Error('Failed to get public URL for uploaded image');
      }
      return data.publicUrl;
    },
  });

export const useStudioImageDelete = () =>
  useMutation({
    mutationFn: async ({ imageUrl }) => {
      const objectPath = toObjectPathFromPublicUrl(imageUrl);
      if (!objectPath) {
        return;
      }

      const { error } = await supabase.storage
        .from(STUDIOS_BUCKET)
        .remove([objectPath]);
      if (error) {
        throw new Error(error.message);
      }
    },
  });
