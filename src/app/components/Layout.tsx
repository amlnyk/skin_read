import { Suspense, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { t, type MessageKey } from '@/i18n';
import {
  Icon,
  LoadingState,
  Logo,
  StrayLayerExit,
  TopBandContext,
  TopSlotContext,
  type IconName,
} from '@/ui';
import { ErrorBoundary } from './ErrorBoundary';
import styles from './Layout.module.css';

type Section = 'diary' | 'scan' | 'profile';
type Tab = { to: string; labelKey: MessageKey; icon: IconName; section: Section };

// Three tabs on a wave in the section color; a paper pill slides to the active one.
const tabs: readonly Tab[] = [
  { to: '/', labelKey: 'nav.home', icon: 'diary', section: 'diary' },
  { to: '/scan', labelKey: 'nav.scan', icon: 'scan', section: 'scan' },
  { to: '/profile', labelKey: 'nav.profile', icon: 'profile', section: 'profile' },
];

/** Which tab a path belongs to: the diary owns the routine, the calendar and the day screens. */
export function sectionOf(pathname: string): Section {
  if (pathname.startsWith('/scan')) return 'scan';
  if (pathname.startsWith('/profile')) return 'profile';
  return 'diary';
}

export function Layout() {
  const { pathname } = useLocation();
  const active = sectionOf(pathname);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [band, setBand] = useState<HTMLDivElement | null>(null);
  return (
    <div className={styles.shell}>
      <StrayLayerExit />
      <header className={`${styles.top} ${styles[active]}`}>
        <div className={styles.topInner}>
          <Logo variant={active === 'diary' ? 'headerInverse' : 'header'} label={t('brand.name')} />
          <div ref={setSlot} className={styles.topActions} />
        </div>
        <div ref={setBand} className={styles.band} />
      </header>
      {/* the lower edge of the header is a wave in the same color */}
      <svg
        className={`${styles.wave} ${styles[active]}`}
        viewBox="0 0 300 16"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M0 0H300V6C262 18 225 -2 188 6S112 18 75 8 20 4 0 12Z" />
      </svg>
      <main className={styles.main}>
        <TopSlotContext.Provider value={slot}>
          <TopBandContext.Provider value={band}>
            <ErrorBoundary>
              <Suspense fallback={<LoadingState label={t('common.loading')} />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </TopBandContext.Provider>
        </TopSlotContext.Provider>
      </main>
      <nav className={`${styles.nav} ${styles[active]}`} aria-label={t('nav.label')}>
        {/* mirrors the wave under the header */}
        <svg
          className={styles.navWave}
          viewBox="0 0 300 16"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M0 16H300V10C262 -2 225 18 188 10S112 -2 75 8 20 12 0 4Z" />
        </svg>
        <ul className={styles.list}>
          {tabs.map((tab) => {
            const isActive = tab.section === active;
            return (
              <li key={tab.to} className={styles.item}>
                <Link
                  to={tab.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={isActive ? `${styles.link} ${styles.active}` : styles.link}
                >
                  <Icon name={tab.icon} size={22} />
                  <span className={styles.label}>{t(tab.labelKey)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
