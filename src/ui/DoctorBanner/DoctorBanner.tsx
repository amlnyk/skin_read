import { t } from '@/i18n';
import styles from './DoctorBanner.module.css';

type Props = {
  /** The approved text from content; null while it is not there. */
  message: string | null;
};

// The first thing on the screen when the answers call for a doctor (Figma 07 see_doctor):
// a lavender card with an exclamation mark in an ink circle.
export function DoctorBanner({ message }: Props) {
  return (
    <div className={styles.banner} role="alert">
      <span className={styles.mark} aria-hidden="true">
        {'!'}
      </span>
      <div className={styles.text}>
        <h2 className={styles.title}>{t('profile.doctorBannerTitle')}</h2>
        <p>{message ?? t('common.contentPending')}</p>
      </div>
    </div>
  );
}
