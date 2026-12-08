import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** The place for icon buttons in the app header: an element, or null while it is not there yet. */
export const TopSlotContext = createContext<HTMLElement | null | undefined>(undefined);

// Puts the icon buttons of a screen on the line of the logo. A screen drawn without the app
// header (a test, the design page) keeps them where they are written.
export function TopActions({ children }: { children: ReactNode }) {
  const slot = useContext(TopSlotContext);
  if (slot === undefined) return <>{children}</>;
  return slot ? createPortal(children, slot) : null;
}

/** The place under the logo line, still inside the colored header. */
export const TopBandContext = createContext<HTMLElement | null | undefined>(undefined);

export function TopBand({ children }: { children: ReactNode }) {
  const slot = useContext(TopBandContext);
  if (slot === undefined) return <>{children}</>;
  return slot ? createPortal(children, slot) : null;
}
