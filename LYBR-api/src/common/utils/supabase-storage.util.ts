import { BadRequestException } from '@nestjs/common';

const PUBLIC_OBJECT_PATH_SEGMENT = '/storage/v1/object/public/';
const AVATARS_BUCKET = process.env.SUPABASE_AVATARS_BUCKET ?? 'avatars';
const STUDIOS_BUCKET = process.env.SUPABASE_STUDIOS_BUCKET ?? 'studios';

const parsePublicObjectPath = (url: string): { bucket: string; objectPath: string } | null => {
  try {
    const parsedUrl = new URL(url);
    const markerIndex = parsedUrl.pathname.indexOf(PUBLIC_OBJECT_PATH_SEGMENT);
    if (markerIndex < 0) {
      return null;
    }

    const relativePath = parsedUrl.pathname
      .slice(markerIndex + PUBLIC_OBJECT_PATH_SEGMENT.length)
      .replace(/^\/+/, '');
    const [rawBucket, ...rawRest] = relativePath.split('/');
    const bucket = decodeURIComponent(rawBucket ?? '');
    const objectPath = decodeURIComponent(rawRest.join('/'));

    if (!bucket || !objectPath) {
      return null;
    }

    return { bucket, objectPath };
  } catch {
    return null;
  }
};

export const isSupabasePublicStorageUrl = (url: string): boolean =>
  parsePublicObjectPath(url) !== null;

const ensureAllowedImageExtension = (objectPath: string) => {
  const lower = objectPath.toLowerCase();
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
  if (!allowed.some((ext) => lower.endsWith(ext))) {
    throw new BadRequestException('Image URL must point to a supported image type');
  }
};

export const assertAvatarUrlForUser = (userId: string, avatarUrl: string) => {
  const parsed = parsePublicObjectPath(avatarUrl);
  if (!parsed) {
    throw new BadRequestException('Avatar URL must be a Supabase public storage URL');
  }

  if (parsed.bucket !== AVATARS_BUCKET) {
    throw new BadRequestException(`Avatar URL must be stored in ${AVATARS_BUCKET} bucket`);
  }

  const expectedPrefix = `public/${userId}/`;
  if (!parsed.objectPath.startsWith(expectedPrefix)) {
    throw new BadRequestException('Avatar path does not belong to current user');
  }

  ensureAllowedImageExtension(parsed.objectPath);
};

export const assertStudioImageUrl = (studioId: string, imageUrl: string) => {
  const parsed = parsePublicObjectPath(imageUrl);
  if (!parsed) {
    throw new BadRequestException('Studio image URL must be a Supabase public storage URL');
  }

  if (parsed.bucket !== STUDIOS_BUCKET) {
    throw new BadRequestException(`Studio image URL must be stored in ${STUDIOS_BUCKET} bucket`);
  }

  const expectedPrefix = `public/${studioId}/`;
  if (!parsed.objectPath.startsWith(expectedPrefix)) {
    throw new BadRequestException('Studio image path must match studio id folder');
  }

  ensureAllowedImageExtension(parsed.objectPath);
};
