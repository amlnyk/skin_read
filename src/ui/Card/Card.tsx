import { useId, type ReactNode } from 'react';
import { SectionBar, type Tone } from './SectionBar';
import styles from './Card.module.css';

type Props = {
  children?: ReactNode;
  /** The title in the header bar of the card. */
  title?: ReactNode;
  /** Color of the header bar. */
  tone?: Tone;
  /** "dashed": an empty or optional block; "filled": the whole card takes the tone color. */
  variant?: 'plain' | 'dashed' | 'filled';
  /** Fill color for variant "filled". */
  fill?: Tone;
  level?: 2 | 3;
  className?: string;
};

// A card (Figma "Картка"): paper, 2 px ink border, radius 14, an optional header bar.
// With a title it is a labelled section, so screen readers can jump to it.
export function Card({
  children,
  title,
  tone = 'ink',
  variant = 'plain',
  fill,
  level = 2,
  className,
}: Props) {
  const id = useId();
  const classes = [
    styles.card,
    styles[variant],
    variant === 'filled' && fill ? styles[`fill-${fill}`] : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <section className={classes} aria-labelledby={title ? id : undefined}>
      {title ? (
        <SectionBar tone={tone} level={level} id={id}>
          {title}
        </SectionBar>
      ) : null}
      {children ? <div className={styles.body}>{children}</div> : null}
    </section>
  );
}
