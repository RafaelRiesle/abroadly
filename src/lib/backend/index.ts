import { LocalBackend } from './local';
import type { Backend } from './types';

export type { Backend } from './types';
export { BackendError } from './types';

const SUPABASE_URL = (import.meta.env?.VITE_SUPABASE_URL as string | undefined) ?? '';
const SUPABASE_ANON_KEY = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes('DEIN-PROJEKT'));

let instance: Promise<Backend> | null = null;

/** Liefert Supabase, wenn VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY gesetzt sind – sonst den lokalen Demo-Modus. */
export function getBackend(): Promise<Backend> {
  if (!instance) {
    instance = supabaseConfigured
      ? import('./supabase').then((m) => new m.SupabaseBackend(SUPABASE_URL, SUPABASE_ANON_KEY))
      : Promise.resolve(new LocalBackend());
  }
  return instance;
}
