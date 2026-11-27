import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useI18n } from '../i18n';
import { track } from '../lib/analytics';
import { useRouter } from '../lib/router';
import { buildSearchIndex, searchItems, type SearchItem } from '../lib/search';
import { EventSheet, InfoSheet, TemplateSheet } from '../sheets/Sheets';
import { setPendingScroll, useStepActions } from '../state/actions';
import { useData } from '../state/data';
import { useUi } from '../state/ui';
import { Icon } from './Icon';
import { cx, IconSlot } from './ui';

/** Suchfeld (Dashboard): durchsucht Seiten, Wissen & Material, Q&A, Vorlagen, Unterlagen, Termine und Favoriten. */
export function GlobalSearch({ className }: { className?: string }) {
  const { t, lang } = useI18n();
  const { data } = useData();
  const { navigate } = useRouter();
  const { openSheet } = useUi();
  const { openStep } = useStepActions();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const index = useMemo(() => buildSearchIndex(data), [data, lang]);
  const results = useMemo(() => searchItems(index, query), [index, query]);

  useEffect(() => setActive(0), [query]);

  // Schließen bei Klick außerhalb
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Suchbegriffe (entprellt) für die Analyse erfassen – nur mit Einwilligung aktiv
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const id = window.setTimeout(() => track('search', { query: q, results: results.length }), 1200);
    return () => window.clearTimeout(id);
  }, [query, results.length]);

  const select = (item: SearchItem) => {
    track('search_result_selected', { category: item.category, result: item.id.replace(/^(event|fav)-.*/, '$1') });
    setOpen(false);
    setQuery('');
    const a = item.action;
    switch (a.type) {
      case 'route':
        navigate(a.route);
        break;
      case 'info':
        openSheet(<InfoSheet k={a.key} />);
        break;
      case 'event':
        openSheet(<EventSheet id={a.id} />);
        break;
      case 'template':
        openSheet(<TemplateSheet id={a.id} />);
        break;
      case 'doc':
        setPendingScroll('doc-' + a.doc);
        navigate('unterlagen');
        break;
      case 'step':
        openStep(a.step);
        break;
    }
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[active]) select(results[active]);
    } else if (e.key === 'Escape') {
      if (query) setQuery('');
      else setOpen(false);
    }
  };

  const showList = open && query.trim().length > 0;

  return (
    <div ref={root} className={cx('relative', className)}>
      <div role="search" className="glass flex h-[52px] items-center gap-2 rounded-[26px] pl-4 pr-[6px] focus-within:border-glow/80 focus-within:shadow-[0_0_0_3px_rgba(94,226,168,0.15)]">
        <Icon name="search" className="text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={t('Suchen: Unterlagen, Fristen, Fragen …')}
          aria-label={t('In Abroadly suchen')}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          className="min-w-0 flex-1 bg-transparent text-[14.5px] text-white outline-none placeholder:text-white/45 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button type="button" onClick={() => setQuery('')} aria-label={t('Suche leeren')} className="flex size-9 cursor-pointer items-center justify-center rounded-full text-white/60 hover:text-white">
            <Icon name="x" size={14} />
          </button>
        ) : null}
      </div>

      {showList ? (
        <div className="sheet-panel absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-[min(60dvh,460px)] overflow-y-auto rounded-[22px] border border-glow/60 bg-gradient-to-b from-[rgba(23,51,46,0.98)] to-[#07100e] p-2 shadow-[0_12px_32px_rgba(0,0,0,0.25)]">
          {results.length ? (
            <ul id={listId} role="listbox" aria-label={t('Suchergebnisse')} className="flex flex-col gap-1">
              {results.map((r, i) => (
                <li key={r.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => select(r)}
                    className={cx('flex w-full cursor-pointer items-center gap-3 rounded-[16px] px-3 py-[9px] text-left transition-colors', i === active ? 'bg-glow/14' : 'hover:bg-white/6')}
                  >
                    <IconSlot icon={r.icon} size={34} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[14px] font-semibold text-white">{r.title}</span>
                      <span className="truncate text-[12px] text-white/60">{r.subtitle}</span>
                    </span>
                    <span className="hidden shrink-0 rounded-[11px] bg-white/10 px-[10px] py-[3px] text-[11px] font-semibold text-white/70 sm:inline">{r.category}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div id={listId} className="flex flex-col items-center gap-2 px-4 py-5 text-center">
              <p className="text-[14px] font-semibold text-white">{t('Keine Treffer für „{q}“', { q: query.trim() })}</p>
              <p className="text-[12.5px] leading-[18px] text-white/65">{t('Versuche einen anderen Begriff oder schau im Q&A nach.')}</p>
              <button type="button" onClick={() => navigate('qa')} className="cursor-pointer text-[13px] font-semibold text-glow hover:underline">
                {t('Zum Q&A')}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
