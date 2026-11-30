import type { ReactNode } from 'react';
import { Icon, type IconName } from '../Icon';
import styles from './ListRow.module.css';

type Props = {
  label: string;
  icon?: IconName;
  /** On the right: a tag ("НАЗАВЖДИ"); without it a chevron is shown. */
  trailing?: ReactNode;
  onClick: () => void;
};

// A row of a list inside a card (Figma 24 «Дані»): an icon, a label and a chevron or a tag.
export function ListRow({ label, icon, trailing, onClick }: Props) {
  return (
    <button type="button" className={styles.row} onClick={onClick}>
      {icon ? <Icon name={icon} /> : null}
      <span className={styles.label}>{label}</span>
      {trailing ?? <Icon name="next" />}
    </button>
  );
}
