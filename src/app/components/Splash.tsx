import { t } from '@/i18n';
import { Background, Logo } from '@/ui';
import styles from './Splash.module.css';

// The loading screen (Figma «Екрани · Ранковий туман», 00), shown on every launch for about
// 5 seconds: the app icon comes out of a soft blur and turns into the
// wordmark, which opens from the middle; then the screen fades away by itself. Pure
// CSS, so nothing waits on a timer. Decoration only: hidden from screen readers.
export function Splash() {
  return (
    <div className={styles.splash} aria-hidden="true">
      <Background variant="waves" animated>
        <div className={styles.inner}>
          <div className={styles.logo}>
            <div className={styles.icon}>
              <Logo variant="splash" label={t('brand.name')} />
            </div>
            <div className={styles.word}>
              <Logo variant="full" label={t('brand.name')} />
            </div>
          </div>
        </div>
      </Background>
    </div>
  );
}
