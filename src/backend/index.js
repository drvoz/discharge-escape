import { isConfigured } from '../config.js';
import { createLocalBackend } from './local.js';

// Choose a backend:
//   ?demo=1      → local demo (tabs in one browser)
//   ?emulator=1  → Firebase emulators on localhost
//   otherwise    → Firebase if config.js is filled in, else demo
export async function getBackend() {
  const p = new URLSearchParams(location.search);
  if (p.has('demo') || (!isConfigured() && !p.has('emulator'))) return createLocalBackend();
  const { createFirebaseBackend } = await import('./firebase.js');
  return createFirebaseBackend({ emulator: p.has('emulator') });
}
