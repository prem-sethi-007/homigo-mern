import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// React Router keeps the old scroll position when the URL changes, so a new
// page could open half-way down. Jump to the top whenever the path changes.
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
