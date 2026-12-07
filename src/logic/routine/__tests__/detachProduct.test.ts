import { describe, expect, it } from 'vitest';
import type { Routine } from '@/types';
import { detachProduct } from '../detachProduct';

const routine: Routine = {
  id: 'routine-am',
  slot: 'am',
  steps: [
    {
      id: 'am-cleanser',
      order: 0,
      category: 'cleanser',
      productId: 'p1',
      status: 'owned',
      frequency: 'daily',
    },
    {
      id: 'user-1',
      order: 1,
      category: 'serum',
      productId: 'p1',
      status: 'owned',
      frequency: 'daily',
    },
    {
      id: 'am-moisturizer',
      order: 2,
      category: 'moisturizer',
      status: 'to_choose',
      frequency: 'daily',
    },
  ],
};

describe('detachProduct', () => {
  it('empties a built step, drops an added one and renumbers', () => {
    const result = detachProduct(routine, 'p1');
    expect(result.steps.map((step) => [step.id, step.order, step.status])).toEqual([
      ['am-cleanser', 0, 'to_choose'],
      ['am-moisturizer', 1, 'to_choose'],
    ]);
    expect(result.steps[0]).not.toHaveProperty('productId');
  });

  it('leaves a routine without the product as it is', () => {
    expect(detachProduct(routine, 'other')).toBe(routine);
  });
});
