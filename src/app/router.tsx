import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { t } from '@/i18n';
import { LoadingState } from '@/ui';
import { TodayPage } from '@/features/journal';
import { LoginPage, OnboardingPage } from '@/features/onboarding';
import { AccountPage, ProfilePage, ProfileSkinPage, ResultPage } from '@/features/profile';
import { AnalysisPage, CarePage, RoutineEditorPage } from '@/features/routine';
import { OnboardingGuard } from './guards/OnboardingGuard';
import { Layout } from './components/Layout';
import { ScrollToTop } from './components/ScrollToTop';
import { NotFoundPage } from './pages/NotFoundPage';

// Heavy features are loaded on demand (separate chunks): scan.
// The journal and the settings load on demand too.
const ScanPage = lazy(() => import('@/features/scan').then((m) => ({ default: m.ScanPage })));
const PastePage = lazy(() => import('@/features/scan').then((m) => ({ default: m.PastePage })));
const PhotoPage = lazy(() => import('@/features/scan').then((m) => ({ default: m.PhotoPage })));
const ReviewPage = lazy(() => import('@/features/scan').then((m) => ({ default: m.ReviewPage })));
const ScanResultPage = lazy(() =>
  import('@/features/scan').then((m) => ({ default: m.ScanResultPage })),
);
const CheckProductPage = lazy(() =>
  import('@/features/scan').then((m) => ({ default: m.CheckProductPage })),
);
const HistoryPage = lazy(() => import('@/features/scan').then((m) => ({ default: m.HistoryPage })));
const CollectionPage = lazy(() =>
  import('@/features/products').then((m) => ({ default: m.CollectionPage })),
);
const AddProductPage = lazy(() =>
  import('@/features/products').then((m) => ({ default: m.AddProductPage })),
);
const ProductPage = lazy(() =>
  import('@/features/products').then((m) => ({ default: m.ProductPage })),
);
const CalendarPage = lazy(() =>
  import('@/features/journal').then((m) => ({ default: m.CalendarPage })),
);
const DayPage = lazy(() => import('@/features/journal').then((m) => ({ default: m.DayPage })));
const SettingsPage = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.SettingsPage })),
);
const ConsentsPage = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.ConsentsPage })),
);
const DataPage = lazy(() => import('@/features/settings').then((m) => ({ default: m.DataPage })));
const AboutPage = lazy(() => import('@/features/about').then((m) => ({ default: m.AboutPage })));
const PrivacyPage = lazy(() =>
  import('@/features/about').then((m) => ({ default: m.PrivacyPage })),
);
const DisclaimerPage = lazy(() =>
  import('@/features/about').then((m) => ({ default: m.DisclaimerPage })),
);
// The test has its own full-screen layout (no bottom navigation) and loads on demand.
const TestPage = lazy(() => import('@/features/test').then((m) => ({ default: m.TestPage })));

function Loading() {
  return <LoadingState label={t('common.loading')} />;
}

// Developer screens exist only in the dev build. In production `import.meta.env.DEV` is
// replaced with `false`, so the route and the whole dev feature are dropped from the bundle.
const DevStatePage = import.meta.env.DEV
  ? lazy(() => import('@/features/dev').then((m) => ({ default: m.DevStatePage })))
  : null;

// The design review page is a developer screen too.
const DesignPage = import.meta.env.DEV
  ? lazy(() => import('@/features/design').then((m) => ({ default: m.DesignPage })))
  : null;

const devRoutes: RouteObject[] =
  DevStatePage && DesignPage
    ? [
        {
          path: '/design',
          element: (
            <Suspense fallback={<Loading />}>
              <DesignPage />
            </Suspense>
          ),
        },
        {
          path: '/dev/state',
          element: (
            <Suspense fallback={<Loading />}>
              <DevStatePage />
            </Suspense>
          ),
        },
      ]
    : [];

const screenRoutes: RouteObject[] = [
  { path: '/onboarding', element: <OnboardingPage /> },
  { path: '/login', element: <LoginPage /> },
  ...devRoutes,
  {
    element: <OnboardingGuard />,
    children: [
      {
        path: '/test',
        element: (
          <Suspense fallback={<Loading />}>
            <TestPage />
          </Suspense>
        ),
      },
      {
        path: '/test/result',
        element: <ResultPage />,
      },
      {
        path: '/',
        element: <Layout />,
        children: [
          { index: true, element: <TodayPage /> },
          { path: 'calendar', element: <CalendarPage /> },
          { path: 'day/:date', element: <DayPage /> },
          { path: 'journal', element: <Navigate to="/calendar" replace /> },
          { path: 'routine', element: <RoutineEditorPage /> },
          // the diary stays visible behind the "Є засоби?" pop-up
          {
            path: 'care',
            element: (
              <>
                <TodayPage />
                <CarePage />
              </>
            ),
          },
          { path: 'care/analysis', element: <AnalysisPage /> },
          { path: 'care/products', element: <CollectionPage /> },
          { path: 'care/products/new', element: <AddProductPage /> },
          { path: 'care/products/:id', element: <ProductPage /> },
          { path: 'scan', element: <ScanPage /> },
          { path: 'scan/paste', element: <PastePage /> },
          { path: 'scan/photo', element: <PhotoPage /> },
          { path: 'scan/review', element: <ReviewPage /> },
          { path: 'scan/check/:productId', element: <CheckProductPage /> },
          { path: 'scan/result/:id', element: <ScanResultPage /> },
          { path: 'scan/history', element: <HistoryPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'profile/account', element: <AccountPage /> },
          { path: 'profile/skin', element: <ProfileSkinPage /> },
          { path: 'profile/settings', element: <SettingsPage /> },
          { path: 'profile/settings/consents', element: <ConsentsPage /> },
          { path: 'profile/settings/data', element: <DataPage /> },
          { path: 'profile/about', element: <AboutPage /> },
          { path: 'profile/privacy', element: <PrivacyPage /> },
          { path: 'profile/disclaimer', element: <DisclaimerPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

export const appRoutes: RouteObject[] = [{ element: <ScrollToTop />, children: screenRoutes }];

export function createAppRouter() {
  return createBrowserRouter(appRoutes);
}

export type AppRouter = ReturnType<typeof createAppRouter>;
