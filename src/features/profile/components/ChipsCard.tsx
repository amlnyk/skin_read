import { Card, Tag, type TagTone, type Tone } from '@/ui';
import type { ChipGroup } from '../utils/profileSummary';
import styles from './ProfileCard.module.css';

type Props = { title: string; tone: Tone; groups: readonly ChipGroup[]; tagTone?: TagTone };

// "Шукай у складі" and "Поки уникай": a card with a colored bar; the labels are split by what
// they are for (the skin type, a state, the person's own limits).
export function ChipsCard({ title, tone, groups, tagTone = 'outline' }: Props) {
  if (groups.length === 0) return null;
  return (
    <Card title={title} tone={tone}>
      {groups.map((group) => (
        <section key={group.title} className={styles.group}>
          <h3 className="caps">{group.title}</h3>
          <ul className={styles.tags}>
            {group.labels.map((label) => (
              <li key={label}>
                <Tag tone={tagTone}>{label}</Tag>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Card>
  );
}
