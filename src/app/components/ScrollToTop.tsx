import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

// Every new screen opens from its top: without this the browser keeps the scroll of the previous
// one. Only the address path counts, so opening a sheet (same path) does not move the page.
export function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);
  return <Outlet />;
}
