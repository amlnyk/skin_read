import { t } from '@/i18n';
import { Background, Logo } from '@/ui';
import styles from './Splash.module.css';

// The loading screen (Figma «Екрани · Ранковий туман», 00), shown on every launch for about
// 5 seconds: the logo appears, an ink bar scans the word READ inside its brackets like a scanner
// and fades, then the screen fades away by itself. Pure CSS, so nothing waits on
// a timer and the app under it loads in the meantime. Decoration only: hidden from screen readers.
export function Splash() {
  return (
    <div className={styles.splash} aria-hidden="true">
      <Background variant="splash" animated>
        <div className={styles.inner}>
          <div className={styles.logo}>
            <Logo variant="full" label={t('brand.name')} />
            <span className={styles.scanBar} />
          </div>
        </div>
      </Background>
    </div>
  );
}
