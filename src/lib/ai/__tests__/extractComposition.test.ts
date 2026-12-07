import { describe, expect, it } from 'vitest';
import { extractComposition } from '../extractComposition';

describe('extractComposition', () => {
  it('starts after the marker and joins the lines', () => {
    expect(extractComposition('Use daily.\nINGREDIENTS: Aqua, Glyce-\nrin,\nUrea')).toBe(
      'Aqua, Glycerin, Urea',
    );
  });

  it('keeps a bare list and refuses text that is not a list', () => {
    expect(extractComposition('Aqua, Glycerin, Urea')).toBe('Aqua, Glycerin, Urea');
    expect(extractComposition('~ | 12 ml')).toBeNull();
  });

  it('finds the full list when the colon is lost or the advert says "ingredients" too', () => {
    expect(extractComposition('SKLADNIKI/ INGREDIENTS Aqua, Betaine')).toBe('Aqua, Betaine');
    expect(extractComposition('Active ingredients: kiwi.\nINGREDIENTS:\nUrea, Betaine')).toBe(
      'Urea, Betaine',
    );
  });
});
