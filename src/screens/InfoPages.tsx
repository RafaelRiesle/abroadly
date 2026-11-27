import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { Screen, TopBar } from '../components/Layout';
import { Checkbox, cx, Hero, IconSlot, PrimaryButton, SecondaryButton, Tag } from '../components/ui';
import { tr, useI18n } from '../i18n';
import { HOUSING_CHECKLIST, HOUSING_TIPS, INFO_TILES, QA_ITEMS, SCHOLARSHIP_SECTIONS, SCHOLARSHIPS, TEMPLATES, type InfoTile } from '../lib/content';
import { useRouter } from '../lib/router';
import { normalize } from '../lib/search';
import { InfoSheet, TemplateSheet } from '../sheets/Sheets';
import { useUserData } from '../state/data';
import { useUi } from '../state/ui';

function BackBar({ help }: { help?: () => void }) {
  const { back, navigate } = useRouter();
  return <TopBar onBack={() => back('start')} pill={tr('Profil')} onHelp={help} onPill={() => navigate('profil')} />;
}

// ---------------------------------------------------------------------------
export function InfosScreen() {
  const { navigate } = useRouter();
  const { openSheet } = useUi();
  const { t } = useI18n();
  const open = (tile: InfoTile) => ('route' in tile.target ? navigate(tile.target.route) : openSheet(<InfoSheet k={tile.target.info} />));
  return (
    <Screen width="wide" topbar={<BackBar />}>
      <Hero eyebrow={t('Abroadly · Zusatzinfos & Material')} title={t('Wissen & Material')} />
      <p className="mt-1 text-[14px] text-white/70">{t('Zusätzliche Informationen, Anleitungen und Material für dein Auslandssemester.')}</p>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {INFO_TILES.map((tile) => (
          <button
            key={tile.key}
            type="button"
            onClick={() => open(tile)}
            className="glass flex min-h-[158px] cursor-pointer flex-col items-start gap-1 rounded-[22px] p-4 text-left transition-colors hover:bg-white/10"
          >
            <IconSlot icon={tile.icon} size={34} tone="white" className="mb-[14px]" />
            <span className="whitespace-pre-line text-[17px] font-semibold leading-[20px] text-white">{t(tile.title)}</span>
            <span className="text-[12.5px] leading-[16px] text-white/65">{t(tile.subtitle)}</span>
            <span className="mt-auto flex items-center gap-1 pt-3 text-[12.5px] font-semibold text-glow">
              {t('Mehr erfahren')} <Icon name="arrow-right" size={14} />
            </span>
          </button>
        ))}
      </div>
      <button type="button" onClick={() => navigate('qa')} className="glass mt-3 flex w-full cursor-pointer items-center gap-3 rounded-[22px] p-4 text-left transition-colors hover:bg-white/10">
        <IconSlot icon="help" size={36} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px] font-semibold text-white">{t('Du hast eine konkrete Frage?')}</span>
          <span className="text-[12.5px] leading-[16px] text-white/65">{t('Im Q&A findest du Antworten auf häufige Fragen.')}</span>
        </span>
        <Icon name="arrow-right" className="text-glow" />
      </button>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
export function ScholarshipsScreen() {
  const { navigate } = useRouter();
  const { openSheet } = useUi();
  const { t } = useI18n();
  const items: { key: string; title: string; text: string; icon: IconName; placeholder?: boolean; open: () => void }[] = [
    { key: 'daad', title: 'DAAD', text: t('Informationen zur Förderung'), icon: 'award', open: () => navigate('stipendium-daad') },
    { key: 'jw', title: 'JW', text: t('Informationen zur Förderung'), icon: 'award', open: () => navigate('stipendium-jw') },
    ...[1, 2, 3].map((i) => ({ key: 'p' + i, title: '…', text: t('Weiteres Angebot (Platzhalter)'), icon: 'more' as IconName, placeholder: true, open: () => openSheet(<InfoSheet k="weitere-foerderung" />) })),
  ];
  return (
    <Screen width="wide" topbar={<BackBar help={() => openSheet(<InfoSheet k="stipendienfragen" />)} />}>
      <Hero eyebrow={t('Wissen & Material')} title={t('Stipendien')} />
      <p className="mt-1 text-[14.5px] text-white/70">{t('Fördermöglichkeiten im Überblick')}</p>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {items.map((it) => (
          <button
            key={it.key}
            type="button"
            onClick={it.open}
            className={cx(
              'flex min-h-[160px] cursor-pointer flex-col items-start gap-1 rounded-[22px] p-4 text-left transition-colors',
              it.placeholder ? 'border border-dashed border-white/22 bg-white/3 hover:bg-white/6' : 'glass hover:bg-white/10',
            )}
          >
            <IconSlot icon={it.icon} size={34} tone="white" className="mb-3" />
            <span className={cx('text-[17px] font-semibold', it.placeholder ? 'text-white/55' : 'text-white')}>{it.title}</span>
            <span className={cx('text-[12.5px] leading-[16px]', it.placeholder ? 'text-white/45' : 'text-white/70')}>{it.text}</span>
            <span className={cx('mt-auto flex items-center gap-1 pt-3 text-[12.5px] font-semibold', it.placeholder ? 'text-glow/60' : 'text-glow')}>
              {t('Mehr')} <Icon name="arrow-right" size={14} />
            </span>
          </button>
        ))}
      </div>
    </Screen>
  );
}

export function ScholarshipDetailScreen({ id }: { id: 'daad' | 'jw' }) {
  const { navigate } = useRouter();
  const { t } = useI18n();
  const s = SCHOLARSHIPS[id];
  const sections: { icon: IconName; title: string; text: string }[] = [
    { icon: 'info', title: t('Über das Angebot'), text: t(s.about) },
    { icon: 'list', title: t('Voraussetzungen'), text: t(SCHOLARSHIP_SECTIONS.requirements) },
    { icon: 'clock', title: t('Unterlagen & Fristen'), text: t(SCHOLARSHIP_SECTIONS.documents) },
  ];
  return (
    <Screen
      topbar={<BackBar />}
      bottom={
        <>
          <PrimaryButton icon={false} onClick={() => navigate('stipendien')}>
            {t('← Alle Stipendien')}
          </PrimaryButton>
          <SecondaryButton onClick={() => navigate('start')}>{t('Zum Dashboard')}</SecondaryButton>
        </>
      }
    >
      <Hero eyebrow={t('Stipendien · Detailansicht')} title={s.title} />
      <div className="mt-5 flex flex-col gap-3">
        {sections.map((sec) => (
          <section key={sec.title} className="glass flex flex-col gap-3 rounded-[22px] p-[18px]">
            <h2 className="flex items-center gap-3 text-[17px] font-semibold text-white">
              <IconSlot icon={sec.icon} size={34} tone="white" iconSize={sec.icon === 'info' ? 16 : undefined} />
              {sec.title}
            </h2>
            <p className="text-[14px] leading-[21px] text-white/75">{sec.text}</p>
          </section>
        ))}
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
export function TemplatesScreen() {
  const { navigate } = useRouter();
  const { openSheet } = useUi();
  const { t } = useI18n();
  return (
    <Screen topbar={<BackBar />}>
      <Hero eyebrow={t('Abroadly · Vorlagen')} title={t('Vorlagen')} subtitle={t('Muster, Anleitungen & Downloads zu deinen Dokumenten.')} />
      <div className="mt-5 flex flex-col gap-3">
        {TEMPLATES.map((tpl) => (
          <button key={tpl.id} type="button" onClick={() => openSheet(<TemplateSheet id={tpl.id} />)} className="glass flex w-full cursor-pointer items-center gap-3 rounded-[22px] p-4 text-left transition-colors hover:bg-white/10">
            <IconSlot icon="file" size={40} />
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <span className="text-[16px] font-semibold text-white">{t(tpl.title)}</span>
              <span className="text-[12.5px] leading-[16px] text-white/65">{t(tpl.subtitle)}</span>
            </span>
            <Icon name="download" size={20} className="text-glow" />
          </button>
        ))}
        <button type="button" onClick={() => navigate('unterlagen')} className="glass flex w-full cursor-pointer items-center gap-3 rounded-[22px] p-4 text-left transition-colors hover:bg-white/10">
          <IconSlot icon="folder" size={40} />
          <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <span className="text-[16px] font-semibold text-white">{t('Zu deinen Unterlagen')}</span>
            <span className="text-[12.5px] leading-[16px] text-white/65">{t('Hochladen und Status ansehen')}</span>
          </span>
          <Icon name="arrow-right" size={18} className="text-glow" />
        </button>
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
export function QAScreen() {
  const { navigate, route } = useRouter();
  const { openSheet } = useUi();
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const deepLink = route.param && QA_ITEMS.some((q) => q.id === route.param) ? route.param : null;
  const [open, setOpen] = useState<string | null>(deepLink ?? QA_ITEMS[0].id);

  // Aus der Suche: gewählte Frage öffnen und hinscrollen
  useEffect(() => {
    if (!deepLink) return;
    setOpen(deepLink);
    window.setTimeout(() => document.getElementById('qa-card-' + deepLink)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
  }, [deepLink]);

  const results = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return QA_ITEMS;
    return QA_ITEMS.filter((q) => {
      const hay = normalize(`${tr(q.category)} ${tr(q.question)} ${tr(q.answer)} ${tr(q.hint)} ${q.category} ${q.question}`);
      return terms.every((term) => hay.includes(term));
    });
  }, [query]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setQuery(input);
    const firstTerm = normalize(input.trim().split(/\s+/)[0] ?? '');
    const first = QA_ITEMS.find((q) => normalize(`${tr(q.category)} ${tr(q.question)} ${tr(q.answer)}`).includes(firstTerm));
    if (input.trim() && first) setOpen(first.id);
  };

  return (
    <Screen topbar={<BackBar />}>
      <Hero eyebrow={t('Abroadly · Q&A')} title={t('Q&A')} />
      <p className="mt-2 text-[14.5px] leading-[18px] text-white/70">{t('Antworten auf häufige Fragen rund um Ankunft und Studienstart.')}</p>
      <form onSubmit={submit} role="search" className="glass mt-4 flex h-[50px] items-center gap-2 rounded-[25px] pl-4 pr-[6px]">
        <Icon name="search" className="text-muted" />
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (!e.target.value) setQuery('');
          }}
          placeholder={t('Was möchtest du wissen?')}
          aria-label={t('Was möchtest du wissen?')}
          className="min-w-0 flex-1 bg-transparent text-[14.5px] text-white outline-none placeholder:text-white/45"
        />
        {input ? (
          <button type="button" onClick={() => { setInput(''); setQuery(''); }} aria-label={t('Suche leeren')} className="flex size-8 cursor-pointer items-center justify-center rounded-full text-white/60 hover:text-white">
            <Icon name="x" size={14} />
          </button>
        ) : null}
        <button type="submit" className="flex h-[36px] cursor-pointer items-center justify-center rounded-[18px] border border-white/20 bg-white/8 px-4 text-[13px] font-medium text-white hover:bg-white/12">
          {t('Suchen')}
        </button>
      </form>
      <div className="mt-5 flex items-center">
        <h2 className="flex-1 text-[17px] font-semibold text-white">{query ? t('Suchergebnisse') : t('Häufige Fragen')}</h2>
        <Tag tone="glow">
          {results.length === 1 ? t('1 Antwort') : t('{n} Antworten', { n: results.length })}
        </Tag>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {results.map((q) => {
          const isOpen = open === q.id;
          return (
            <article key={q.id} id={'qa-card-' + q.id} className={cx('glass scroll-mt-28 rounded-[22px] transition-colors', isOpen && 'border-glow/55 bg-white/10 shadow-[0_0_16px_rgba(94,226,168,0.18)]')}>
              <button type="button" aria-expanded={isOpen} aria-controls={`qa-${q.id}`} onClick={() => setOpen(isOpen ? null : q.id)} className="flex w-full cursor-pointer items-start gap-3 p-[18px] text-left">
                <span className="flex min-w-0 flex-1 flex-col items-start gap-[10px]">
                  <Tag tone={isOpen ? 'glow' : 'default'}>{t(q.category)}</Tag>
                  <span className="text-[16px] font-semibold leading-[21px] text-white">{t(q.question)}</span>
                </span>
                <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} className="mt-[2px] text-muted" />
              </button>
              {isOpen ? (
                <div id={`qa-${q.id}`} className="flex flex-col gap-3 px-[18px] pb-[18px]">
                  <p className="text-[13.5px] leading-[21px] text-white/75">{t(q.answer)}</p>
                  <p className="rounded-[12px] bg-glow/10 px-3 py-2 text-[12.5px] font-medium leading-[16px] text-glow">{t(q.hint)}</p>
                  {q.link ? (
                    <button type="button" onClick={() => navigate(q.link!.route)} className="flex cursor-pointer items-center gap-1 self-start text-[13px] font-semibold text-glow hover:underline">
                      {t(q.link.label)} <Icon name="arrow-right" size={14} />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
        {!results.length ? (
          <div className="glass flex flex-col items-center gap-3 rounded-[22px] p-6 text-center">
            <p className="text-[15px] font-semibold text-white">{t('Keine passende Antwort gefunden')}</p>
            <p className="text-[13px] leading-[19px] text-white/65">{t('Formuliere deine Frage anders oder wende dich direkt an dein International Office.')}</p>
            <SecondaryButton className="max-w-[240px]" onClick={() => openSheet(<InfoSheet k="kontakt" />)}>
              {t('Kontakt aufnehmen')}
            </SecondaryButton>
          </div>
        ) : null}
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
export function HousingScreen() {
  const { navigate } = useRouter();
  const { data, toggleHousing } = useUserData();
  const checked = data.profile.housingChecklist;
  const { t } = useI18n();
  return (
    <Screen topbar={<BackBar />}>
      <Hero eyebrow={t('Wissen & Material · Wohnen')} title={t('Wohnen')} subtitle={t('Hinweise für deine Unterkunft.')} />
      <section className="glass mt-5 flex flex-col gap-3 rounded-[24px] p-[18px]" aria-labelledby="wohnen-check">
        <div className="flex items-center">
          <h2 id="wohnen-check" className="flex-1 text-[18px] font-semibold text-white">
            {t('Deine Checkliste vor dem Einzug')}
          </h2>
          <Tag tone={checked.length === HOUSING_CHECKLIST.length ? 'glow' : 'default'}>
            {HOUSING_CHECKLIST.filter((c) => checked.includes(c.id)).length}/{HOUSING_CHECKLIST.length}
          </Tag>
        </div>
        <p className="text-[13px] leading-[19px] text-white/70">{t('Vertrag, Gesamtkosten und Übergabetermin klären. Frage auch nach der Wohnungsgeberbestätigung und prüfe die Anmeldung bei deiner Stadt.')}</p>
        <div className="flex flex-col gap-[10px]">
          {HOUSING_CHECKLIST.map((c) => (
            <Checkbox key={c.id} size={18} checked={checked.includes(c.id)} onChange={() => toggleHousing(c.id)} label={t(c.label)} />
          ))}
        </div>
      </section>
      <h2 className="mt-6 text-[18px] font-semibold text-white">{t('Sicher zur Unterkunft')}</h2>
      <div className="mt-3 flex flex-col gap-3">
        {HOUSING_TIPS.map((tip) => (
          <section key={tip.title} className="glass flex gap-3 rounded-[22px] p-4">
            <IconSlot icon={tip.icon} size={34} iconSize={tip.icon === 'lock' ? 17 : undefined} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h3 className="text-[15px] font-semibold text-white">{t(tip.title)}</h3>
              <p className="text-[13px] leading-[19px] text-white/70">{t(tip.text)}</p>
            </div>
          </section>
        ))}
      </div>
      <section className="glass mt-3 flex flex-col gap-3 rounded-[24px] p-[18px]">
        <h2 className="text-[17px] font-semibold text-white">{t('Wo du weitersuchen kannst')}</h2>
        <p className="text-[13px] leading-[19px] text-white/70">{t('Prüfe Wohnheime beim zuständigen Studierendenwerk und Hinweise deiner Hochschule. Das International Office kann lokale Suchwege für dein Auslandssemester nennen.')}</p>
        <SecondaryButton className="h-[44px] rounded-[22px]" onClick={() => navigate('qa')}>
          {t('Fragen zum Wohnen? Zum Q&A →')}
        </SecondaryButton>
      </section>
    </Screen>
  );
}
