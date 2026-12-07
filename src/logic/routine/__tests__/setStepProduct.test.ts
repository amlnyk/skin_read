import { describe, expect, it } from 'vitest';
import type { Routine } from '@/types';
import { setStepProduct } from '../setStepProduct';

const routine: Routine = {
  id: 'routine-am',
  slot: 'am',
  steps: [
    { id: 'am-cleanser', order: 0, category: 'cleanser', status: 'to_choose', frequency: 'daily' },
  ],
};

describe('setStepProduct', () => {
  it('puts a product on the step and takes it off again', () => {
    const filled = setStepProduct(routine, 'am-cleanser', 'p1');
    expect(filled.steps[0]).toMatchObject({ productId: 'p1', status: 'owned' });
    const empty = setStepProduct(filled, 'am-cleanser', null);
    expect(empty.steps[0]).not.toHaveProperty('productId');
    expect(empty.steps[0]?.status).toBe('to_choose');
  });
});
