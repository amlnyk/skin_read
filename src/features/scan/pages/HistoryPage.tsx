import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/i18n';
import { useAppStore, useAppStoreApi } from '@/store';
import type { ScanStatus } from '@/types';
import { ActionCard, Button, EmptyState, Header, Modal } from '@/ui';
import { shortDay } from '../utils/dates';
import styles from '../styles/scan.module.css';

// Each status keeps its color and its sign, so the list never relies on color alone.
const BADGE: Record<
  ScanStatus,
  { tone: 'eucalyptus' | 'apricot' | 'ink' | 'paper'; symbol: string }
> = {
  may_fit: { tone: 'eucalyptus', symbol: '✓' },
  caution: { tone: 'apricot', symbol: '!' },
  personal_warnings: { tone: 'ink', symbol: '✕' },
  insufficient_info: { tone: 'paper', symbol: '?' },
};

// Figma 22 «Історія сканувань»: the checked products by month, newest first. A result made for an
// older profile says so on its own screen and offers «Перевірити знову».
export function HistoryPage() {
  const navigate = useNavigate();
  const store = useAppStoreApi();
  const scans = useAppStore((state) => state.scans);
  const [confirming, setConfirming] = useState(false);
  const sorted = [...scans].sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));

  const months = new Map<string, typeof sorted>();
  for (const scan of sorted) {
    const month = new Date(scan.checkedAt).toLocaleDateString('uk-UA', {
      month: 'long',
      year: 'numeric',
    });
    months.set(month, [...(months.get(month) ?? []), scan]);
  }

  return (
    <section className={styles.page}>
      <Header
        back={{ onClick: () => navigate('/scan'), label: t('scan.back') }}
        label={t('scan.historyLabel')}
      />
      <h1 className="display-l">{t('scan.historyHeading')}</h1>

      {sorted.length === 0 ? (
        <EmptyState title={t('scan.historyEmptyTitle')} text={t('scan.historyEmptyText')} />
      ) : null}

      {[...months.entries()].map(([month, items]) => (
        <section key={month} className={styles.group} aria-label={month}>
          <h2 className="caps">{month}</h2>
          {items.map((scan) => (
            <ActionCard
              key={scan.id}
              size="m"
              dashed={scan.status === 'insufficient_info'}
              badge={BADGE[scan.status]}
              title={scan.productSnapshot.name}
              text={`${shortDay(scan.checkedAt)} · ${t(`scan.stamp.${scan.status}`)}`}
              onClick={() => navigate(`/scan/result/${scan.id}`)}
            />
          ))}
        </section>
      ))}

      {sorted.length > 0 ? (
        <div className={styles.footer}>
          <Button fullWidth variant="secondary" icon="trash" onClick={() => setConfirming(true)}>
            {t('scan.historyClear')}
          </Button>
        </div>
      ) : null}

      {confirming ? (
        <Modal
          title={t('scan.historyClearTitle')}
          onClose={() => setConfirming(false)}
          actions={
            <>
              <Button
                fullWidth
                variant="accent"
                icon="trash"
                onClick={() => {
                  store.getState().actions.scans.set([]);
                  setConfirming(false);
                }}
              >
                {t('scan.historyClearConfirm')}
              </Button>
              <Button fullWidth variant="secondary" onClick={() => setConfirming(false)}>
                {t('scan.cancel')}
              </Button>
            </>
          }
        >
          <p>{t('scan.historyClearText')}</p>
        </Modal>
      ) : null}
    </section>
  );
}
