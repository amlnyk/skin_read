import logoFull from './logo-full.svg';
import logoHeader from './logo-header.svg';
import logoInverse from './logo-inverse.svg';
import logoMark from './logo-mark.svg';
import styles from './Logo.module.css';

type Variant = 'full' | 'compact' | 'inverse' | 'mark' | 'splash' | 'header' | 'headerInverse';

// Size of each variant in CSS pixels. The wordmark keeps the Figma ratio 383 x 123.
const SIZE: Record<Variant, { src: string; width: number; height: number }> = {
  full: { src: logoFull, width: 284, height: 91 }, // splash, welcome
  compact: { src: logoFull, width: 100, height: 32 }, // headers
  inverse: { src: logoInverse, width: 284, height: 91 }, // on ink or eucalyptus
  mark: { src: logoMark, width: 48, height: 48 }, // the app icon "[s]"
  header: { src: logoHeader, width: 100, height: 32 }, // on apricot or lavender
  headerInverse: { src: logoInverse, width: 100, height: 32 }, // on eucalyptus
  splash: { src: logoMark, width: 144, height: 144 }, // loading screen
};

type Props = {
  variant?: Variant;
  /** Text for screen readers. The caller passes it from t(), so the brand name is not hardcoded here. */
  label: string;
};

// The Skinread logo «SKIN [READ]» (Figma "Лого/Основне", "Лого/Інверсне", "Іконка застосунку/Темна").
// The SVG files are exported from Figma with outlined letters, so the logo looks the same without
// any font and must not be redrawn in code.
export function Logo({ variant = 'full', label }: Props) {
  const { src, width, height } = SIZE[variant];
  return <img className={styles.logo} src={src} width={width} height={height} alt={label} />;
}
