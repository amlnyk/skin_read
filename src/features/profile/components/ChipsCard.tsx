import { Card, Tag, type TagTone, type Tone } from '@/ui';
import styles from './ProfileCard.module.css';

type Props = { title: string; tone: Tone; labels: readonly string[]; tagTone?: TagTone };

// "Шукай у складі" and "Поки уникай": a card with a colored bar and the labels as tags.
export function ChipsCard({ title, tone, labels, tagTone = 'outline' }: Props) {
  if (labels.length === 0) return null;
  return (
    <Card title={title} tone={tone}>
      <ul className={styles.tags}>
        {labels.map((label) => (
          <li key={label}>
            <Tag tone={tagTone}>{label}</Tag>
          </li>
        ))}
      </ul>
    </Card>
  );
}
