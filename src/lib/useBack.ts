import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// One rule for every "Back": return to the screen the person really came from. When the screen
// was opened directly (a reload, a saved link) there is no previous screen inside the app, so
// we go to the logical parent instead (`fallback`).
export function useBack(fallback: string): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  const hasHistory = location.key !== 'default';
  return useCallback(() => {
    if (hasHistory) navigate(-1);
    else navigate(fallback, { replace: true });
  }, [hasHistory, navigate, fallback]);
}
