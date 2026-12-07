import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { t, type MessageKey } from '@/i18n';
import { Icon, LoadingState, StrayLayerExit, type IconName } from '@/ui';
import { ErrorBoundary } from './ErrorBoundary';
import styles from './Layout.module.css';

type Section = 'diary' | 'scan' | 'profile';
type Tab = { to: string; labelKey: MessageKey; icon: IconName; section: Section };

// Three tabs (Figma "Таб-бар"): the active tab takes the color of its section.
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
  return (
    <div className={styles.shell}>
      <StrayLayerExit />
      <main className={styles.main}>
        <ErrorBoundary>
          <Suspense fallback={<LoadingState label={t('common.loading')} />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <nav className={styles.nav} aria-label={t('nav.label')}>
        <ul className={styles.list}>
          {tabs.map((tab) => {
            const isActive = tab.section === active;
            return (
              <li key={tab.to} className={styles.item}>
                <Link
                  to={tab.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={
                    isActive
                      ? `${styles.link} ${styles.active} ${styles[tab.section]}`
                      : styles.link
                  }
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
