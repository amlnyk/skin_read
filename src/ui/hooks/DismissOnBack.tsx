import { useEffect, useRef } from 'react';
import { useInRouterContext, useLocation, useNavigate } from 'react-router-dom';

// How many sheets or dialogs are open right now (read by `useStrayLayerExit`).
let openLayers = 0;

type LayerState = { layer?: boolean } & Record<string, unknown>;

function Layer({ onDismiss }: { onDismiss: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dismissRef = useRef(onDismiss);
  const layerKey = useRef<string | null>(null);
  const pushed = useRef(false);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  // Opening adds one history entry (same address), so the phone's «Back» closes the sheet
  // instead of leaving the screen.
  useEffect(() => {
    openLayers += 1;
    if (!pushed.current) {
      pushed.current = true;
      const state = (location.state ?? {}) as LayerState;
      navigate(`${location.pathname}${location.search}${location.hash}`, {
        state: { ...state, layer: true },
      });
    }
    return () => {
      openLayers -= 1;
      // Closed by the buttons: take our entry out of the history again. If the screen was left
      // by a link, the history already points elsewhere and nothing is undone.
      const current = (window.history.state as { key?: string } | null)?.key;
      if (layerKey.current !== null && current === layerKey.current) {
        layerKey.current = null;
        navigate(-1);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the layer opens
  }, []);

  useEffect(() => {
    const isLayer = (location.state as LayerState | null)?.layer === true;
    if (isLayer && layerKey.current === null) {
      layerKey.current = location.key;
    } else if (layerKey.current !== null && location.key !== layerKey.current) {
      // «Back» was pressed: the entry is already gone, so just close.
      layerKey.current = null;
      dismissRef.current();
    }
  }, [location]);

  return null;
}

/** Renders nothing; makes the system «Back» close the sheet or dialog it sits in. */
export function DismissOnBack({ onDismiss }: { onDismiss: () => void }) {
  const inRouter = useInRouterContext();
  return inRouter ? <Layer onDismiss={onDismiss} /> : null;
}

/**
 * If «Back» lands on an entry that belongs to a sheet which is no longer on screen (the sheet
 * was left by a link and the person came back), go one step further so no press is wasted.
 */
export function StrayLayerExit() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if ((location.state as LayerState | null)?.layer === true && openLayers === 0) {
      navigate(-1);
    }
  }, [location, navigate]);
  return null;
}
