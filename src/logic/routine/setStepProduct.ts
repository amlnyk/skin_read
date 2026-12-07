import type { Routine, RoutineStep } from '@/types';

// Changes the product of one step. Without a product the step waits for a choice again.
export function setStepProduct(
  routine: Routine,
  stepId: string,
  productId: string | null,
): Routine {
  return {
    ...routine,
    steps: routine.steps.map((step) => (step.id === stepId ? withProduct(step, productId) : step)),
  };
}

function withProduct(step: RoutineStep, productId: string | null): RoutineStep {
  if (productId !== null) return { ...step, productId, status: 'owned' };
  const next: RoutineStep = {
    ...step,
    status: step.id.includes('-opt-') ? 'optional' : 'to_choose',
  };
  delete next.productId;
  return next;
}
