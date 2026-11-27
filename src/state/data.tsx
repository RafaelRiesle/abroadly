import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { tr, useI18n } from '../i18n';
import { track } from '../lib/analytics';
import { BackendError } from '../lib/backend';
import { uid } from '../lib/backend/types';
import { TODO_DEADLINE } from '../lib/content';
import type { AgendaEvent, DocType, Favorite, Profile, UserData } from '../lib/types';
import { DOC_ORDER, MAX_FAVORITES, MAX_FILE_SIZE } from '../lib/types';
import { useAuth } from './auth';
import { useUi } from './ui';

export type StepKey = 'personal' | 'university' | 'la' | 'lang';
export interface Step {
  key: StepKey;
  label: string;
  done: boolean;
}

export interface SystemTodo {
  title: string;
  stepLabel: string;
  stepKey: StepKey | null;
  done: boolean;
  due: string;
}

interface DataCtx {
  data: UserData | null;
  loading: boolean;
  loadError: string | null;
  reload: () => void;
  steps: Step[];
  doneCount: number;
  progress: number;
  nextStep: Step | null;
  uploadedCount: number;
  todo: SystemTodo;
  personalComplete: boolean;
  updateProfile: (patch: Partial<Profile>, successMessage?: string) => Promise<boolean>;
  addFavorite: (fav: Omit<Favorite, 'id'>) => Promise<boolean>;
  removeFavorite: (id: string) => Promise<void>;
  moveFavorite: (id: string, dir: -1 | 1) => Promise<void>;
  confirmSelection: () => Promise<boolean>;
  saveEvent: (event: AgendaEvent) => Promise<boolean>;
  deleteEvent: (id: string) => Promise<boolean>;
  uploadDocument: (type: DocType, file: File) => Promise<boolean>;
  removeDocument: (type: DocType) => Promise<boolean>;
  openDocument: (type: DocType) => Promise<string | null>;
  toggleHousing: (id: string) => Promise<void>;
  validateFile: (file: File) => string | null;
}

const Ctx = createContext<DataCtx | null>(null);

function errMsg(e: unknown, fallback: string) {
  return e instanceof BackendError ? e.message : fallback;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, backend } = useAuth();
  const { toast, closeSheet } = useUi();
  const { lang } = useI18n();
  const [data, setData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const dataRef = useRef<UserData | null>(null);
  dataRef.current = data;

  useEffect(() => {
    if (!user || !backend) {
      closeSheet();
      setData(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setLoadError(null);
    backend
      .loadUserData(user)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setLoadError(errMsg(e, tr('Deine Daten konnten nicht geladen werden.'))))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user, backend, nonce, closeSheet]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  /** Optimistisches Update mit Rollback bei Fehlern. */
  const mutate = useCallback(
    async (apply: (d: UserData) => UserData, persist: (d: UserData) => Promise<void>, errorText: string) => {
      const prev = dataRef.current;
      if (!prev || !user) return false;
      const next = apply(prev);
      setData(next);
      dataRef.current = next;
      try {
        await persist(next);
        return true;
      } catch (e) {
        setData(prev);
        dataRef.current = prev;
        toast(errMsg(e, errorText), 'error');
        return false;
      }
    },
    [user, toast],
  );

  const personalComplete = !!data && !!(data.profile.firstName.trim() && data.profile.lastName.trim() && data.profile.matrikel.trim() && data.profile.email.trim());

  const steps: Step[] = useMemo(() => {
    if (!data) return [];
    return [
      { key: 'personal', label: tr('Persönliche Angaben'), done: personalComplete },
      { key: 'university', label: tr('Wunschhochschule'), done: data.profile.selectionConfirmed },
      { key: 'la', label: tr('Learning Agreement'), done: !!data.documents.la },
      { key: 'lang', label: tr('Sprachnachweis'), done: !!data.documents.lang },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, personalComplete, lang]);

  const doneCount = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done) ?? null;
  const uploadedCount = data ? DOC_ORDER.filter((t) => data.documents[t]).length : 0;

  const todo: SystemTodo = useMemo(() => {
    const titles: Record<StepKey, string> = {
      personal: tr('Persönliche Angaben ergänzen'),
      university: tr('Wunschhochschule bestätigen'),
      la: tr('Learning Agreement hochladen'),
      lang: tr('Sprachnachweis hochladen'),
    };
    if (!nextStep) return { title: tr('Alle Unterlagen hinterlegt'), stepLabel: tr('Sprachnachweis'), stepKey: null, done: true, due: TODO_DEADLINE };
    return { title: titles[nextStep.key], stepLabel: nextStep.label, stepKey: nextStep.key, done: false, due: TODO_DEADLINE };
  }, [nextStep]);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>, successMessage?: string) => {
      const ok = await mutate(
        (d) => ({ ...d, profile: { ...d.profile, ...patch } }),
        () => backend!.saveProfile(user!.id, patch),
        tr('Deine Änderungen konnten nicht gespeichert werden.'),
      );
      if (ok && successMessage) toast(successMessage);
      return ok;
    },
    [mutate, backend, user, toast],
  );

  /** Speichert Favoriten; ändert sich die erste Wahl nach der Bestätigung, wird die Bestätigung zurückgesetzt. */
  const commitFavorites = useCallback(
    async (next: Favorite[]) => {
      const d = dataRef.current;
      if (!d) return false;
      const firstChanged = d.profile.selectionConfirmed && next[0]?.name !== d.profile.confirmedUniversity;
      const ok = await mutate(
        (cur) => ({
          ...cur,
          favorites: next,
          profile: firstChanged ? { ...cur.profile, selectionConfirmed: false, confirmedUniversity: null, confirmedAt: null } : cur.profile,
        }),
        async () => {
          await backend!.saveFavorites(user!.id, next);
          if (firstChanged) await backend!.saveProfile(user!.id, { selectionConfirmed: false, confirmedUniversity: null, confirmedAt: null });
        },
        tr('Deine Favoriten konnten nicht gespeichert werden.'),
      );
      if (ok && firstChanged) toast(tr('Deine erste Wahl hat sich geändert. Bitte bestätige deine Auswahl erneut.'), 'info');
      return ok;
    },
    [mutate, backend, user, toast],
  );

  const addFavorite = useCallback(
    async (fav: Omit<Favorite, 'id'>) => {
      const d = dataRef.current;
      if (!d) return false;
      if (d.favorites.length >= MAX_FAVORITES) {
        toast(tr('Du kannst höchstens {max} Favoriten speichern.', { max: MAX_FAVORITES }), 'error');
        return false;
      }
      if (d.favorites.some((f) => f.name.toLowerCase() === fav.name.trim().toLowerCase())) {
        toast(tr('{name} ist bereits in deinen Favoriten.', { name: fav.name }), 'error');
        return false;
      }
      const ok = await commitFavorites([...d.favorites, { id: uid(), name: fav.name.trim(), location: fav.location.trim() }]);
      if (ok) {
        toast(tr('{name} wurde zu deinen Favoriten hinzugefügt.', { name: fav.name }));
        track('favorite_added', { count: d.favorites.length + 1 });
      }
      return ok;
    },
    [commitFavorites, toast],
  );

  const removeFavorite = useCallback(
    async (id: string) => {
      const d = dataRef.current;
      if (!d) return;
      const fav = d.favorites.find((f) => f.id === id);
      const ok = await commitFavorites(d.favorites.filter((f) => f.id !== id));
      if (ok && fav) {
        toast(tr('{name} wurde entfernt.', { name: fav.name }));
        track('favorite_removed');
      }
    },
    [commitFavorites, toast],
  );

  const moveFavorite = useCallback(
    async (id: string, dir: -1 | 1) => {
      const d = dataRef.current;
      if (!d) return;
      const i = d.favorites.findIndex((f) => f.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.favorites.length) return;
      const next = [...d.favorites];
      [next[i], next[j]] = [next[j], next[i]];
      await commitFavorites(next);
    },
    [commitFavorites],
  );

  const confirmSelection = useCallback(async () => {
    const d = dataRef.current;
    if (!d || !d.favorites.length) {
      toast(tr('Füge zuerst mindestens eine Hochschule zu deinen Favoriten hinzu.'), 'error');
      return false;
    }
    const patch: Partial<Profile> = { selectionConfirmed: true, confirmedUniversity: d.favorites[0].name, confirmedAt: new Date().toISOString() };
    const ok = await mutate((cur) => ({ ...cur, profile: { ...cur.profile, ...patch } }), () => backend!.saveProfile(user!.id, patch), tr('Deine Auswahl konnte nicht bestätigt werden.'));
    if (ok) track('selection_confirmed', { favorites: d.favorites.length });
    return ok;
  }, [mutate, backend, user, toast]);

  const saveEvent = useCallback(
    async (event: AgendaEvent) =>
      mutate(
        (d) => {
          const exists = d.events.some((e) => e.id === event.id);
          return { ...d, events: exists ? d.events.map((e) => (e.id === event.id ? event : e)) : [...d.events, event] };
        },
        () => backend!.upsertEvent(user!.id, event),
        tr('Der Termin konnte nicht gespeichert werden.'),
      ),
    [mutate, backend, user],
  );

  const deleteEvent = useCallback(
    async (id: string) =>
      mutate((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) }), () => backend!.deleteEvent(user!.id, id), tr('Der Termin konnte nicht gelöscht werden.')),
    [mutate, backend, user],
  );

  const validateFile = useCallback((file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) return tr('Bitte lade eine PDF-Datei hoch.');
    if (file.size > MAX_FILE_SIZE) return tr('Die Datei ist größer als 5 MB. Bitte verkleinere sie und versuche es erneut.');
    if (file.size === 0) return tr('Die Datei ist leer.');
    return null;
  }, []);

  const uploadDocument = useCallback(
    async (type: DocType, file: File) => {
      const d = dataRef.current;
      if (!d || !backend || !user) return false;
      const invalid = validateFile(file);
      if (invalid) {
        toast(invalid, 'error');
        return false;
      }
      try {
        const record = await backend.uploadDocument(user.id, type, file, d.documents[type]);
        setData((cur) => (cur ? { ...cur, documents: { ...cur.documents, [type]: record } } : cur));
        track('document_uploaded', { type, replaced: !!d.documents[type] });
        return true;
      } catch (e) {
        toast(errMsg(e, tr('Die Datei konnte nicht hochgeladen werden.')), 'error');
        return false;
      }
    },
    [backend, user, toast, validateFile],
  );

  const removeDocument = useCallback(
    async (type: DocType) => {
      const d = dataRef.current;
      const rec = d?.documents[type];
      if (!d || !rec || !backend || !user) return false;
      return mutate(
        (cur) => {
          const docs = { ...cur.documents };
          delete docs[type];
          return { ...cur, documents: docs };
        },
        () => backend.removeDocument(user.id, rec),
        tr('Das Dokument konnte nicht entfernt werden.'),
      );
    },
    [mutate, backend, user],
  );

  const openDocument = useCallback(
    async (type: DocType) => {
      const rec = dataRef.current?.documents[type];
      if (!rec || !backend || !user) return null;
      try {
        return await backend.getDocumentUrl(user.id, rec);
      } catch (e) {
        toast(errMsg(e, tr('Die Datei konnte nicht geöffnet werden.')), 'error');
        return null;
      }
    },
    [backend, user, toast],
  );

  const toggleHousing = useCallback(
    async (id: string) => {
      const d = dataRef.current;
      if (!d) return;
      const list = d.profile.housingChecklist.includes(id) ? d.profile.housingChecklist.filter((x) => x !== id) : [...d.profile.housingChecklist, id];
      await updateProfile({ housingChecklist: list });
    },
    [updateProfile],
  );

  const value: DataCtx = {
    data,
    loading,
    loadError,
    reload,
    steps,
    doneCount,
    progress: steps.length ? doneCount / steps.length : 0,
    nextStep,
    uploadedCount,
    todo,
    personalComplete,
    updateProfile,
    addFavorite,
    removeFavorite,
    moveFavorite,
    confirmSelection,
    saveEvent,
    deleteEvent,
    uploadDocument,
    removeDocument,
    openDocument,
    toggleHousing,
    validateFile,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useData außerhalb des DataProvider');
  return c;
}

/** Für Screens, die nur mit geladenen Daten rendern. */
export function useUserData() {
  const ctx = useData();
  if (!ctx.data) throw new Error('Daten noch nicht geladen');
  return { ...ctx, data: ctx.data };
}
