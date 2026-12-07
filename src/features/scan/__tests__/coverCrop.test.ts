import { describe, expect, it } from 'vitest';
import { coverCrop } from '../utils/coverCrop';

describe('coverCrop', () => {
  it('cuts the sides of a wide video shown in a square box', () => {
    expect(coverCrop({ width: 200, height: 100 }, { width: 50, height: 50 })).toEqual({
      x: 50,
      y: 0,
      width: 100,
      height: 100,
    });
  });
});
