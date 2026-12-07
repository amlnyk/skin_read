import type { Routine, RoutineStep } from '@/types';

// "Remove from the routine": a step that was added together with the product disappears; a step
// of the built routine stays and waits for another product again.

function emptied(step: RoutineStep): RoutineStep {
  const next: RoutineStep = {
    ...step,
    status: step.id.includes('-opt-') ? 'optional' : 'to_choose',
  };
  delete next.productId;
  return next;
}

export function detachProduct(routine: Routine, productId: string): Routine {
  if (!routine.steps.some((step) => step.productId === productId)) return routine;
  return {
    ...routine,
    steps: routine.steps
      .filter((step) => step.productId !== productId || !step.id.startsWith('user-'))
      .map((step) => (step.productId === productId ? emptied(step) : step))
      .map((step, order) => ({ ...step, order })),
  };
}
