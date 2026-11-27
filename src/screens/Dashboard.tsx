import { useMemo, useState, type CSSProperties } from 'react';
import { GlobalSearch } from '../components/GlobalSearch';
import { Icon, PlaneGlyph, type IconName } from '../components/Icon';
import { Orb, TopBar } from '../components/Layout';
import { cx, IconSlot, InfoButton, PrimaryButton } from '../components/ui';
import { tr, trData, useI18n } from '../i18n';
import { formatDayMonth, monthShort, parseISODate, semesterKind, semesterShort, todayISO } from '../lib/format';
import { useRouter } from '../lib/router';
import { MAX_FAVORITES, type AgendaEvent } from '../lib/types';
import { EventSheet, InfoSheet, StaySheet, TodoSheet } from '../sheets/Sheets';
import { useStepActions } from '../state/actions';
import { useUserData } from '../state/data';
import { useUi } from '../state/ui';

const KIND_ICON: Record<AgendaEvent['kind'], IconName> = { todo: 'todo', meeting: 'users', event: 'calendar' };
const kindLabel = (k: AgendaEvent['kind']) => ({ todo: tr('To-do'), meeting: tr('Meeting'), event: tr('Event') })[k];
/** Vom International Office angelegte Termine werden übersetzt angezeigt, eigene Titel bleiben unverändert. */
export const eventTitle = (e: AgendaEvent) => (e.createdBy === 'office' ? trData(e.title) : e.title);

/**
 * Dashboard nach Layout-Entwurf:
 *   links:  Geplantes Semester · Favoriten  |  rechts: Suchfeld
 *   links:  Bewerbungszeitstrahl            |  rechts: Fortschritt, Meine Unterlagen · Vorlagen, Q&A · Wissen & Material
 */
export function DashboardScreen() {
  const { navigate } = useRouter();
  const { t } = useI18n();

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <TopBar pill={t('Profil')} onPill={() => navigate('profil')} />
      <main className="relative z-10 mx-auto w-full max-w-[440px] px-6 pb-[150px] pt-4 md:max-w-[760px] lg:max-w-[1100px]">
        <h1 className="sr-only">{t('Dashboard')}</h1>
        <div className="dash-grid">
          <ProfileSummary className="dash-stats" />
          <GlobalSearch className="dash-search" />
          <Timeline className="dash-timeline" />
          <Progress className="dash-progress" />
          <DocumentTiles className="dash-tiles" />
          <QuickLinks className="dash-links" />
        </div>
      </main>
      <Orb />
    </div>
  );
}

// ---------------------------------------------------------------------------
function Progress({ className }: { className?: string }) {
  const { steps, doneCount, progress } = useUserData();
  const { openStep } = useStepActions();
  const { openSheet } = useUi();
  const { t } = useI18n();
  const remaining = steps.length - doneCount;
  const statusText = remaining === 0 ? t('Bereit zum Abflug') : remaining === 1 ? t('Noch 1 Etappe bis zum Abflug') : t('Noch {n} Etappen bis zum Abflug', { n: remaining });

  return (
    <section className={cx('glass flex flex-col gap-[10px] rounded-[22px] p-5', className)} aria-labelledby="fortschritt-title">
      <div className="flex items-center gap-2">
        <h2 id="fortschritt-title" className="min-w-0 flex-1 text-[19px] font-semibold text-white">
          {t('Fortschritt')}
        </h2>
        <InfoButton label={t('Was bedeutet der Fortschritt?')} onClick={() => openSheet(<InfoSheet k="fortschritt" />)} />
        <span className="pl-1 text-[17px] font-semibold text-glow">{Math.round(progress * 100)} %</span>
      </div>
      <div className="h-[5px] w-full overflow-hidden rounded-[3px] bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={t('Fortschritt')}>
        <div className="h-full bg-gradient-to-r from-forest to-glow transition-[width] duration-700" style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="text-[13px] font-semibold text-glow">{statusText}</p>
      <ul className="flex flex-col gap-[8px]">
        {steps.map((s) => (
          <li key={s.key}>
            <button type="button" onClick={() => openStep(s.key)} className="group flex cursor-pointer items-center gap-[10px] text-left">
              {s.done ? (
                <span className="flex size-[20px] shrink-0 items-center justify-center rounded-[10px] bg-glow text-ink shadow-[0_0_8px_rgba(94,226,168,0.5)]">
                  <Icon name="check" />
                </span>
              ) : (
                <span className="size-[20px] shrink-0 rounded-[10px] border-[1.5px] border-white/35 transition-colors group-hover:border-glow/70" />
              )}
              <span className={cx('text-[14px] group-hover:text-white', s.done ? 'text-white' : 'text-white/70')}>{s.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DocumentTiles({ className }: { className?: string }) {
  const { uploadedCount } = useUserData();
  const { navigate } = useRouter();
  const { t } = useI18n();
  const tiles: { icon: IconName; title: string; text: string; to: string }[] = [
    { icon: 'folder', title: t('Meine Unterlagen'), text: t('{n} von 4 Pflichtunterlagen hochgeladen', { n: uploadedCount }), to: 'unterlagen' },
    { icon: 'download', title: t('Vorlagen'), text: t('Muster & Anleitungen zum Herunterladen'), to: 'vorlagen' },
  ];
  return (
    <div className={cx('grid grid-cols-2 gap-3', className)}>
      {tiles.map((tile) => (
        <button key={tile.to} type="button" onClick={() => navigate(tile.to)} className="glass flex min-w-0 cursor-pointer flex-col gap-2 rounded-[20px] p-4 text-left transition-colors hover:bg-white/10">
          <span className="flex w-full items-center gap-2">
            <IconSlot icon={tile.icon} />
            <span className="flex-1" />
            <Icon name="arrow-right" className="text-muted" />
          </span>
          <span className="w-full text-[16px] font-semibold text-white">{tile.title}</span>
          <span className="w-full text-[12px] leading-[16px] text-white/65">{tile.text}</span>
        </button>
      ))}
    </div>
  );
}

/** Q&A und „Wissen & Material“ (ehemals „Info“) als große Pillen-Buttons. */
function QuickLinks({ className }: { className?: string }) {
  const { navigate } = useRouter();
  const { t } = useI18n();
  const links: { label: string; sub: string; icon: IconName; to: string }[] = [
    { label: t('Q&A'), sub: t('Häufige Fragen'), icon: 'help', to: 'qa' },
    { label: t('Wissen & Material'), sub: t('Infos, Stipendien, Wohnen & mehr'), icon: 'list', to: 'infos' },
  ];
  return (
    <nav aria-label={t('Weitere Bereiche')} className={cx('grid grid-cols-2 gap-3', className)}>
      {links.map((l) => (
        <button
          key={l.to}
          type="button"
          onClick={() => navigate(l.to)}
          className="glass flex min-h-[60px] cursor-pointer items-center justify-center gap-[10px] rounded-[30px] px-4 py-2 text-left transition-colors hover:bg-white/10"
        >
          <Icon name={l.icon} size={18} className="shrink-0 text-glow" />
          <span className="flex min-w-0 flex-col">
            <span className="text-[15.5px] font-semibold leading-[19px] text-white">{l.label}</span>
            <span className="hidden truncate text-[11.5px] text-white/60 sm:block">{l.sub}</span>
          </span>
        </button>
      ))}
    </nav>
  );
}

function ProfileSummary({ className }: { className?: string }) {
  const { data } = useUserData();
  const { navigate } = useRouter();
  const { openSheet } = useUi();
  const { t } = useI18n();
  const fav = data.favorites;
  return (
    <section className={cx('grid grid-cols-2 gap-3', className)} aria-label={t('Dein Profil')}>
      <button type="button" onClick={() => openSheet(<StaySheet />)} className="glass flex min-w-0 cursor-pointer flex-col items-start gap-[2px] rounded-[22px] p-4 text-left transition-colors hover:bg-white/10">
        <span className="text-[12px] text-white/60">{t('Geplantes Semester')}</span>
        <span className="text-[24px] font-semibold text-white">{semesterShort(data.profile.semester)}</span>
        <span className="text-[12px] font-medium text-glow">{semesterKind(data.profile.semester)}</span>
      </button>
      <button type="button" onClick={() => navigate('profil')} className="glass flex min-w-0 cursor-pointer flex-col items-start gap-[2px] rounded-[22px] p-4 text-left transition-colors hover:bg-white/10">
        <span className="text-[12px] text-white/60">{t('Favoriten')}</span>
        <span className="text-[24px] font-semibold text-white">{t('{n} von {max}', { n: fav.length, max: MAX_FAVORITES })}</span>
        <span className="max-w-full truncate text-[12px] font-medium text-glow">{fav[0] ? trData(fav[0].name) : t('Noch keine Favoriten')}</span>
      </button>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Bewerbungszeitstrahl
// ---------------------------------------------------------------------------
function monthWindow(today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  return [0, 1, 2, 3].map((i) => new Date(start.getFullYear(), start.getMonth() + i, 1));
}

/** Position eines Datums auf dem Zeitstrahl (0 = erster Monatsknoten, 1 = letzter). */
function positionOf(date: Date, nodes: Date[]): number | null {
  if (date < nodes[0]) return null;
  for (let k = 0; k < 3; k++) {
    if (date < nodes[k + 1]) {
      const days = (nodes[k + 1].getTime() - nodes[k].getTime()) / 864e5;
      const frac = (date.getTime() - nodes[k].getTime()) / 864e5 / days;
      return (k + frac) / 3;
    }
  }
  return date.getTime() === nodes[3].getTime() ? 1 : null;
}

const at = (f: number): CSSProperties => ({ left: `calc(8px + (100% - 16px) * ${f})` });

function Timeline({ className }: { className?: string }) {
  const { data, todo, progress } = useUserData();
  const { openSheet } = useUi();
  const { navigate } = useRouter();
  const [showPast, setShowPast] = useState(false);
  const { t } = useI18n();
  const today = new Date();
  const todayStr = todayISO();
  const nodes = monthWindow(today);
  const todayF = positionOf(new Date(today.getFullYear(), today.getMonth(), today.getDate()), nodes) ?? 0;

  const sorted = useMemo(() => [...data.events].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)), [data.events]);
  const upcoming = sorted.filter((e) => e.date >= todayStr || (e.kind === 'todo' && e.status !== 'done'));
  const past = sorted.filter((e) => !upcoming.includes(e));
  const visible = showPast ? sorted : upcoming;

  type Pin = { key: string; f: number; icon: IconName; done: boolean; label: string; open: () => void };
  const pins: Pin[] = [];
  const todoF = positionOf(parseISODate(todo.due), nodes);
  if (todoF !== null) pins.push({ key: 'sys-todo', f: todoF, icon: todo.done ? 'check' : 'todo', done: todo.done, label: `${t('To-do')}: ${todo.title}`, open: () => openSheet(<TodoSheet />) });
  sorted.forEach((e) => {
    const f = positionOf(parseISODate(e.date), nodes);
    if (f !== null) pins.push({ key: e.id, f, icon: e.kind === 'todo' && e.status === 'done' ? 'check' : KIND_ICON[e.kind], done: e.status === 'done', label: `${kindLabel(e.kind)}: ${eventTitle(e)}`, open: () => openSheet(<EventSheet id={e.id} />) });
  });
  pins.sort((a, b) => a.f - b.f);
  // Überlappende Pins versetzt stapeln
  const lanes: number[] = [];
  const placed = pins.map((p) => {
    let lane = 0;
    while (lanes[lane] !== undefined && p.f - lanes[lane] < 0.09) lane++;
    lanes[lane] = p.f;
    return { ...p, lane: Math.min(lane, 1) };
  });

  return (
    <section className={cx('glass flex flex-col gap-3 rounded-[24px] p-5', className)} aria-labelledby="zeitstrahl-title">
      <div className="flex items-center">
        <h2 id="zeitstrahl-title" className="flex-1 text-[17px] font-semibold text-white">
          {t('Bewerbungszeitstrahl')}
        </h2>
        <InfoButton label={t('So liest du den Zeitstrahl')} onClick={() => openSheet(<InfoSheet k="zeitstrahl" />)} />
      </div>

      <div className="relative h-[100px] w-full" aria-label={t('Zeitstrahl {from} bis {to}', { from: monthShort(nodes[0].getMonth()), to: monthShort(nodes[3].getMonth()) })}>
        <p className="absolute top-0 w-[48px] -translate-x-1/2 text-center text-[11px] font-semibold uppercase tracking-[1.1px] text-glow" style={at(todayF)}>
          {t('Heute')}
        </p>
        <div className="absolute top-[16px] h-[40px] w-px bg-white/28" style={at(todayF)} />

        {placed.map((p) => (
          <div key={p.key}>
            <div className="absolute w-px bg-white/30" style={{ ...at(p.f), top: p.lane ? 34 : 48, height: p.lane ? 28 : 14 }} />
            <button
              type="button"
              onClick={p.open}
              aria-label={p.label}
              title={p.label}
              className={cx(
                'absolute flex size-[26px] -translate-x-1/2 cursor-pointer items-center justify-center rounded-[13px] border-[1.5px] transition-transform hover:scale-110',
                p.done ? 'border-glow bg-glow text-ink shadow-[0_0_10px_rgba(94,226,168,0.6)]' : 'border-glow/70 bg-white/10 text-glow backdrop-blur-[6px]',
              )}
              style={{ ...at(p.f), top: p.lane ? 8 : 22 }}
            >
              <Icon name={p.icon} size={p.icon === 'check' ? 11 : 14} />
            </button>
          </div>
        ))}

        <div className="absolute left-[8px] right-[8px] top-[62px] h-[2px] bg-white/20" />
        <div className="absolute left-[8px] top-[61.5px] h-[3px] bg-gradient-to-r from-forest to-glow shadow-[0_0_8px_rgba(94,226,168,0.8)] transition-[width] duration-700" style={{ width: `calc((100% - 16px) * ${progress})` }} />

        {nodes.map((n, i) => {
          const f = i / 3;
          const reached = f <= progress + 1e-6;
          const current = n.getMonth() === today.getMonth() && n.getFullYear() === today.getFullYear();
          return (
            <div key={i}>
              <span
                className={cx('absolute top-[57px] size-[12px] -translate-x-1/2 rounded-full', reached ? 'bg-glow shadow-[0_0_6px_rgba(94,226,168,0.5)]' : 'border-2 border-white/40 bg-night')}
                style={at(f)}
              />
              <span className={cx('absolute top-[82px] w-[48px] -translate-x-1/2 text-center text-[12px]', current ? 'font-semibold text-white' : 'text-white/60')} style={at(f)}>
                {monthShort(n.getMonth())}
              </span>
            </div>
          );
        })}
        <span className="absolute top-[40px] -translate-x-[1px] text-glow" style={at(1)} title={t('Abflug')}>
          <Icon name="flag" />
        </span>
        <span
          className="absolute top-[47px] flex size-[32px] -translate-x-1/2 items-center justify-center rounded-[16px] border-2 border-white bg-gradient-to-r from-mint to-mint-strong text-ink shadow-[0_0_14px_rgba(94,226,168,0.8)] transition-[left] duration-700"
          style={at(progress)}
          role="img"
          aria-label={t('Dein Fortschritt: {p} %', { p: Math.round(progress * 100) })}
        >
          <span className="rotate-0">
            <PlaneGlyph size={18} />
          </span>
        </span>
      </div>

      <ul className="flex flex-col gap-2">
        <AgendaRow icon={todo.done ? 'check' : 'todo'} done={todo.done} title={todo.title} sub={todo.done ? `${t('To-do')} · ${t('erledigt')}` : `${t('To-do')} · ${t('bis {date}', { date: formatDayMonth(todo.due) })}`} onClick={() => openSheet(<TodoSheet />)} />
        {visible.map((e) => (
          <AgendaRow
            key={e.id}
            icon={e.kind === 'todo' && e.status === 'done' ? 'check' : KIND_ICON[e.kind]}
            done={e.status === 'done'}
            title={eventTitle(e)}
            sub={
              e.kind === 'todo'
                ? `${t('To-do')} · ${e.status === 'done' ? t('erledigt') : t('bis {date}', { date: formatDayMonth(e.date) })}`
                : `${kindLabel(e.kind)} · ${formatDayMonth(e.date)}, ${e.start}${e.locationType === 'online' ? ' · ' + t('Online') : ''}`
            }
            onClick={() => openSheet(<EventSheet id={e.id} />)}
          />
        ))}
      </ul>
      {past.length ? (
        <button type="button" onClick={() => setShowPast((s) => !s)} className="cursor-pointer self-start text-[12.5px] font-semibold text-glow hover:underline">
          {showPast ? t('Frühere Termine ausblenden') : t('Frühere Termine anzeigen ({n})', { n: past.length })}
        </button>
      ) : null}
      <PrimaryButton size="sm" icon={false} onClick={() => navigate('termin-neu')}>
        {t('Termin hinzufügen')}
      </PrimaryButton>
      <p className="text-[11.5px] text-white/50">{t('Musterfristen sind nicht verbindlich. Prüfe die tatsächlichen Termine und Anforderungen beim International Office.')}</p>
    </section>
  );
}

function AgendaRow({ icon, title, sub, onClick, done }: { icon: IconName; title: string; sub: string; onClick: () => void; done?: boolean }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center gap-[10px] rounded-[16px] bg-white/5 p-[10px] text-left transition-colors hover:bg-white/9">
        <span
          className={cx(
            'flex size-[30px] shrink-0 items-center justify-center rounded-[15px] border-[1.5px]',
            done ? 'border-glow bg-glow text-ink shadow-[0_0_10px_rgba(94,226,168,0.5)]' : 'border-glow/70 bg-white/10 text-glow',
          )}
        >
          <Icon name={icon} size={icon === 'check' ? 12 : 17} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span className="truncate text-[13.5px] font-semibold text-white">{title}</span>
          <span className="truncate text-[12px] text-white/65">{sub}</span>
        </span>
      </button>
    </li>
  );
}
