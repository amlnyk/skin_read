import { z } from 'zod';
import type { StorageAdapter } from '../ports';

// The local account: one per device, no server. It keeps others from signing in under this name; it
// does NOT lock or encrypt the data of the app. The password is kept only as a salted PBKDF2 hash,
// apart from the app's data, so that it never goes into the exported copy.
// Needs crypto.subtle (https or localhost): without it the functions reject.

export const ACCOUNT_KEY = 'skinbarrier:account';
const ITERATIONS = 150_000;

const accountSchema = z.object({
  name: z.string().max(60),
  email: z.string().max(254),
  salt: z.string(),
  hash: z.string(),
});
export type Account = z.infer<typeof accountSchema>;
export type AccountInput = { name: string; email: string; password: string };

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function hashOf(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

export function loadAccount(storage: StorageAdapter): Account | null {
  const saved = storage.getItem(ACCOUNT_KEY);
  if (!saved.ok || saved.value === null) return null;
  try {
    const parsed = accountSchema.safeParse(JSON.parse(saved.value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Creates or replaces the account. null: the device did not let it be saved. */
export async function saveAccount(
  storage: StorageAdapter,
  { name, email, password }: AccountInput,
): Promise<Account | null> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const account = {
    name: name.trim(),
    email: email.trim(),
    salt,
    hash: await hashOf(password, salt),
  };
  return storage.setItem(ACCOUNT_KEY, JSON.stringify(account)).ok ? account : null;
}

export async function checkPassword(account: Account, password: string): Promise<boolean> {
  return (await hashOf(password, account.salt)) === account.hash;
}

export function removeAccount(storage: StorageAdapter): void {
  storage.removeItem(ACCOUNT_KEY);
}
