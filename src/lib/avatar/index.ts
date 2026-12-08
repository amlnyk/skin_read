import { z } from 'zod';
import { browserImageDeps, fitSize, type ImageDeps } from '../image';
import type { StorageAdapter } from '../ports';

// The profile photo: kept only on this device, apart from the app's data (so it is not in the
// exported copy) and never sent anywhere. `allowed` remembers that the person agreed once.

export const AVATAR_KEY = 'skinbarrier:avatar';
const SIDE = 320;

const avatarSchema = z.object({
  allowed: z.boolean(),
  // only a picture made by this app: nothing that could point to the outside
  photo: z.string().startsWith('data:image/jpeg;base64,').nullable(),
});
export type Avatar = z.infer<typeof avatarSchema>;

const EMPTY: Avatar = { allowed: false, photo: null };

export function loadAvatar(storage: StorageAdapter): Avatar {
  const saved = storage.getItem(AVATAR_KEY);
  if (!saved.ok || saved.value === null) return EMPTY;
  try {
    const parsed = avatarSchema.safeParse(JSON.parse(saved.value));
    return parsed.success ? parsed.data : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** false: the device did not let it be saved. */
export function saveAvatar(storage: StorageAdapter, avatar: Avatar): boolean {
  return storage.setItem(AVATAR_KEY, JSON.stringify(avatar)).ok;
}

export function removeAvatar(storage: StorageAdapter): void {
  storage.removeItem(AVATAR_KEY);
}

/** A small JPEG of the picked file as a data URL (drawing it drops EXIF), or null. */
export async function toAvatarPhoto(
  file: Blob,
  deps: ImageDeps = browserImageDeps,
): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  const image = await deps.decode(file);
  if (!image) return null;
  try {
    const size = fitSize(image.width, image.height, SIDE);
    const blob = await deps.encode(image, size.width, size.height, 0.8);
    if (!blob) return null;
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } finally {
    image.release();
  }
}
