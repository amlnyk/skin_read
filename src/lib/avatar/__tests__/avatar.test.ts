import { describe, expect, it } from 'vitest';
import { createMemoryAdapter } from '../../storage';
import type { ImageDeps } from '../../image';
import { AVATAR_KEY, loadAvatar, removeAvatar, saveAvatar, toAvatarPhoto } from '..';

const deps = (sizes: [number, number][] = []): ImageDeps => ({
  decode: async () => ({ width: 1000, height: 500, release: () => undefined }),
  encode: async (_image, width, height) => {
    sizes.push([width, height]);
    return new Blob(['x'], { type: 'image/jpeg' });
  },
});

describe('the profile photo', () => {
  it('is saved on the device and removed', () => {
    const storage = createMemoryAdapter();
    const avatar = { allowed: true, photo: 'data:image/jpeg;base64,eA==' };
    expect(saveAvatar(storage, avatar)).toBe(true);
    expect(loadAvatar(storage)).toEqual(avatar);
    removeAvatar(storage);
    expect(loadAvatar(storage)).toEqual({ allowed: false, photo: null });
  });

  it('ignores a changed record that points to the outside', () => {
    const storage = createMemoryAdapter();
    storage.setItem(AVATAR_KEY, '{"allowed":true,"photo":"https://example.com/a.jpg"}');
    expect(loadAvatar(storage).photo).toBeNull();
  });

  it('shrinks the picture and refuses other files', async () => {
    const sizes: [number, number][] = [];
    const photo = await toAvatarPhoto(new Blob(['a'], { type: 'image/png' }), deps(sizes));
    expect(photo).toMatch(/^data:image\/jpeg;base64,/);
    expect(sizes).toEqual([[320, 160]]);
    expect(await toAvatarPhoto(new Blob(['a'], { type: 'text/plain' }), deps())).toBeNull();
  });
});
