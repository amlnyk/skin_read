import { conditionSchema } from '@/schemas';
import type { Rule } from '../ruleTypes';

// Priority 4: one reference to a text block per chosen condition. Only references:
// the text itself is content and is never generated.
// Combination skin has no block of its own: its one piece of advice is shown under the type
// block (the screen does that), so its reference carries no description (contentId stays null).
export const currentConditions: Rule = {
  id: 'current_conditions',
  priority: 4,
  apply({ fields, content }, draft) {
    for (const condition of conditionSchema.options) {
      if (!fields.conditions.includes(condition)) continue;
      // "Sensitive" and "reactive" are one block on the screen ("Чутлива / реактивна").
      if (condition === 'reactive' && fields.conditions.includes('sensitive')) continue;
      const record = content.conditions.find((item) => item.condition === condition);
      const contentId = record && record.description !== null ? record.id : null;
      draft.conditionBlocks.push({ kind: 'condition', key: condition, contentId });
    }
  },
};
