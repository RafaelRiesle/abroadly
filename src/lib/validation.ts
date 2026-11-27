const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Bitte gib deine E-Mail-Adresse ein.';
  if (!EMAIL_RE.test(v)) return 'Bitte gib eine gültige E-Mail-Adresse ein.';
  return null;
}

/** Passwort-Richtlinie aus dem Design: ≥ 12 Zeichen, Groß- und Kleinbuchstaben, mindestens eine Zahl. */
export function validatePassword(value: string): string | null {
  if (!value) return 'Bitte lege ein Passwort fest.';
  if (value.length < 12) return 'Das Passwort muss mindestens 12 Zeichen lang sein.';
  if (!/[a-zäöüß]/.test(value)) return 'Das Passwort braucht mindestens einen Kleinbuchstaben.';
  if (!/[A-ZÄÖÜ]/.test(value)) return 'Das Passwort braucht mindestens einen Großbuchstaben.';
  if (!/\d/.test(value)) return 'Das Passwort braucht mindestens eine Zahl.';
  return null;
}

export function validateRequired(value: string, label: string): string | null {
  return value.trim() ? null : `Bitte gib ${label} ein.`;
}

export function validateMatrikel(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Bitte gib deine Matrikelnummer ein.';
  if (!/^[A-Za-z0-9-]{4,15}$/.test(v)) return 'Die Matrikelnummer darf 4–15 Ziffern oder Buchstaben enthalten.';
  return null;
}

export function passwordChecks(value: string) {
  return [
    { label: 'Mindestens 12 Zeichen', ok: value.length >= 12 },
    { label: 'Groß- und Kleinbuchstaben', ok: /[a-zäöüß]/.test(value) && /[A-ZÄÖÜ]/.test(value) },
    { label: 'Mindestens eine Zahl', ok: /\d/.test(value) },
  ];
}
