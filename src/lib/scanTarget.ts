import { useSyncExternalStore } from 'react';
import type { ProductCategory, Slot } from '@/types';

// The routine step the person is looking for a product for ("Сканувати засіб" in the step
// sheet). It lives only while the app is open: it is a hint for the scanner, not saved data.
export type ScanTarget = {
  slot: Slot;
  category: ProductCategory;
  name: string;
  /** The step to put the product on (it replaces what the step has). */
  stepId?: string;
};

let target: ScanTarget | null = null;
const listeners = new Set<() => void>();

export function setScanTarget(next: ScanTarget | null): void {
  target = next;
  listeners.forEach((listener) => listener());
}

export function getScanTarget(): ScanTarget | null {
  return target;
}

export function useScanTarget(): ScanTarget | null {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  }, getScanTarget);
}
