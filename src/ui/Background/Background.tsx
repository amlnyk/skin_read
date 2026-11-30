import { useId, type ReactNode } from 'react';
import { SWIRL_PATHS, SWIRL_VIEWBOX, WAVES_POLYGONS } from '../Pattern/patternPaths';
import styles from './Background.module.css';

/**
 * plain: paper; waves: the splash screen (faint vertical waves over the whole screen);
 * swirl: the analysis screen (a big faint swirl in the middle).
 */
export type BackgroundVariant = 'plain' | 'waves' | 'swirl';

type Props = {
  variant: BackgroundVariant;
  /** The swirl turns slowly (off with reduced motion). */
  animated?: boolean;
  children?: ReactNode;
};

// The paper of a screen with an optional faint pattern from the design (apricot 24%).
// The pattern is decoration only, so it is hidden from screen readers.
export function Background({ variant, animated = false, children }: Props) {
  const id = useId();
  return (
    <div className={styles.root}>
      {variant === 'waves' ? (
        <svg className={styles.layer} aria-hidden="true" focusable="false">
          <defs>
            <pattern
              id={id}
              width="350"
              height="64"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(90) scale(2.4)"
            >
              {WAVES_POLYGONS.map((points) => (
                <polygon key={points.slice(0, 24)} points={points} />
              ))}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
      ) : null}
      {variant === 'swirl' ? (
        <svg
          className={animated ? `${styles.swirl} ${styles.turning}` : styles.swirl}
          viewBox={SWIRL_VIEWBOX}
          aria-hidden="true"
          focusable="false"
        >
          {SWIRL_PATHS.map((d) => (
            <path key={d.slice(0, 24)} d={d} />
          ))}
        </svg>
      ) : null}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
