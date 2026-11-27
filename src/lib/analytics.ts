/**
 * Produktanalyse mit PostHog (EU-Cloud).
 * - Wird nur geladen und gestartet, wenn die Person in die Analyse-Cookies eingewilligt hat.
 * - Projekt-Key über VITE_POSTHOG_KEY, Host optional über VITE_POSTHOG_HOST (Standard: EU).
 * - Personen werden nur mit der internen Konto-ID verknüpft – keine Namen oder E-Mail-Adressen.
 */
import type { PostHog } from 'posthog-js';

const KEY = ((import.meta.env?.VITE_POSTHOG_KEY as string | undefined) ?? '').trim();
const HOST = ((import.meta.env?.VITE_POSTHOG_HOST as string | undefined) ?? '').trim() || 'https://eu.i.posthog.com';

export const analyticsConfigured = KEY.length > 0;

let client: PostHog | null = null;
let loading: Promise<PostHog | null> | null = null;
let enabled = false;
let pendingUser: string | null = null;

function load(): Promise<PostHog | null> {
  if (!analyticsConfigured) return Promise.resolve(null);
  if (!loading) {
    loading = import('posthog-js')
      .then(({ default: posthog }) => {
        posthog.init(KEY, {
          api_host: HOST,
          ui_host: HOST.includes('eu.') ? 'https://eu.posthog.com' : 'https://us.posthog.com',
          person_profiles: 'identified_only',
          capture_pageview: false, // Hash-Routing: Seitenaufrufe werden manuell erfasst
          capture_pageleave: true,
          autocapture: true,
          mask_all_text: true, // keine Inhalte (z. B. Namen) aus Klicks übertragen
          mask_all_element_attributes: true,
          disable_session_recording: true,
          persistence: 'localStorage+cookie',
          respect_dnt: true,
        });
        client = posthog;
        return posthog;
      })
      .catch((e) => {
        console.warn('PostHog konnte nicht geladen werden.', e);
        return null;
      });
  }
  return loading;
}

/** Nach Einwilligung aufrufen. */
export async function enableAnalytics() {
  enabled = true;
  const ph = await load();
  if (!ph || !enabled) return;
  ph.set_config({ disable_persistence: false });
  if (ph.has_opted_out_capturing()) ph.opt_in_capturing();
  if (pendingUser) ph.identify(pendingUser);
}

/** Bei Widerruf: Erfassung stoppen und PostHog-Daten im Browser entfernen. */
export function disableAnalytics() {
  enabled = false;
  if (client) {
    client.opt_out_capturing();
    // erst Persistenz abschalten, sonst schreibt reset() sofort eine neue ID in Cookie/Speicher
    client.set_config({ disable_persistence: true });
    client.reset();
  }
  clearAnalyticsStorage();
  // PostHog speichert teils verzögert – kurz danach noch einmal aufräumen
  window.setTimeout(clearAnalyticsStorage, 500);
}

function clearAnalyticsStorage() {
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith('ph_') || k.startsWith('__ph'))
      .forEach((k) => window.localStorage.removeItem(k));
    Object.keys(window.sessionStorage)
      .filter((k) => k.startsWith('ph_') || k.startsWith('__ph'))
      .forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    /* ignore */
  }
  document.cookie.split(';').forEach((c) => {
    const name = c.split('=')[0]?.trim();
    if (name && (name.startsWith('ph_') || name.startsWith('__ph'))) {
      document.cookie = `${name}=; Max-Age=0; path=/`;
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${window.location.hostname}`;
    }
  });
}

export function track(event: string, properties?: Record<string, unknown>) {
  if (!enabled || !client) return;
  client.capture(event, properties);
}

export function pageview(route: string) {
  if (!enabled || !client) return;
  client.capture('$pageview', { $current_url: window.location.href, route });
}

/** Verknüpft Ereignisse mit der Konto-ID (ohne personenbezogene Merkmale). */
export function identify(userId: string | null) {
  pendingUser = userId;
  if (!enabled || !client) return;
  if (userId) client.identify(userId);
}

/** Beim Abmelden / Löschen: anonyme ID neu vergeben. */
export function resetAnalytics() {
  pendingUser = null;
  if (client && enabled) client.reset();
}

export function setAnalyticsProperty(props: Record<string, unknown>) {
  if (!enabled || !client) return;
  client.register(props);
}
