import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { setScanTarget, useScanTarget } from '@/lib/scanTarget';
import { useServices } from '@/lib/services';
import { useAppStore } from '@/store';
import { ActionCard, Button, EmptyState, IconButton } from '@/ui';
import styles from '../styles/scan.module.css';

// Figma 14 «Сканер»: the entrance. Pasting the composition always works; the label photo is
// offered where the build has it switched on (VITE_FEATURE_PHOTO_SCAN).
export function ScanPage() {
  const navigate = useNavigate();
  const profile = useAppStore((state) => state.profile);
  const { features } = useServices();
  const target = useScanTarget();

  return (
    <section className={styles.page}>
      <div className={styles.top}>
        <span className="caps">{t('scan.label')}</span>
        <IconButton
          icon="clock"
          label={t('scan.history')}
          onClick={() => navigate('/scan/history')}
        />
      </div>
      <h1 className={styles.hero}>{t('scan.heroTitle')}</h1>
      <p className={styles.text}>{t('scan.heroText')}</p>

      {target ? (
        <div role="status" className={styles.target}>
          <p className={styles.small}>
            {t('scan.targetText', {
              name: target.name,
              slot: t(target.slot === 'am' ? 'products.slotAm' : 'products.slotPm'),
            })}
          </p>
          <Button variant="text" onClick={() => setScanTarget(null)}>
            {t('scan.targetCancel')}
          </Button>
        </div>
      ) : null}

      {!profile ? (
        <EmptyState title={t('scan.noProfile')}>
          <Button onClick={() => navigate('/test')}>{t('diary.startTest')}</Button>
        </EmptyState>
      ) : null}

      {features.photoScan ? (
        <ActionCard
          tone="apricot"
          icon="cam"
          title={t('scan.photoLink')}
          text={t('scan.photoCardText')}
          onClick={() => navigate('/scan/photo')}
        />
      ) : null}
      <ActionCard
        icon="text"
        title={t('scan.pasteCard')}
        text={t('scan.pasteCardText')}
        onClick={() => navigate('/scan/paste')}
      />
      {features.photoScan ? null : (
        <p className={styles.note}>{`${t('scan.photoLink')}: ${t('scan.photoSoon')}`}</p>
      )}

      <nav className={styles.more} aria-label={t('scan.moreLabel')}>
        <span className="caps">{t('scan.moreLabel')}</span>
        <ActionCard
          size="m"
          title={t('scan.myProducts')}
          onClick={() => navigate('/care/products')}
        />
        <ActionCard
          size="m"
          title={t('scan.manualLink')}
          onClick={() => navigate('/care/products/new')}
        />
      </nav>
    </section>
  );
}
