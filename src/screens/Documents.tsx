import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Layout';
import { Chip, cx, Hero, IconSlot, PrimaryButton, Tag } from '../components/ui';
import { tr, useI18n } from '../i18n';
import { track } from '../lib/analytics';
import { TEMPLATES } from '../lib/content';
import { formatDateTime, formatFileSize } from '../lib/format';
import { openFile } from '../lib/download';
import { useRouter } from '../lib/router';
import { DOC_META, DOC_ORDER, type DocType } from '../lib/types';
import { ConfirmSheet, InfoSheet, ReviewSheet, TemplateSheet, UploadSheet } from '../sheets/Sheets';
import { takePendingScroll } from '../state/actions';
import { useUserData } from '../state/data';
import { useUi } from '../state/ui';

export function DocumentsScreen() {
  const { data, uploadedCount, removeDocument, openDocument } = useUserData();
  const { openSheet, toast } = useUi();
  const { navigate } = useRouter();
  const { t } = useI18n();
  const confirmed = data.profile.selectionConfirmed;
  const missing = DOC_ORDER.filter((t) => !data.documents[t]);
  const complete = missing.length === 0;

  useEffect(() => {
    const target = takePendingScroll();
    if (target) window.setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
  }, []);

  /** Nach dem Upload einer Etappe (LA/SN) zeigt das Dashboard den neuen Fortschritt – wie im Prototyp. */
  const afterUpload = (type: DocType) => {
    if (type === 'la' || type === 'lang') navigate('start');
  };

  const lockFor = (d: DocType): { text: string; why: () => void } | null => {
    if (d === 'la' && !confirmed) return { text: t('Zuerst die Wunschhochschule bestätigen'), why: () => openSheet(<InfoSheet k="erst-bestaetigen" />) };
    if (d === 'lang' && !data.documents.la) return { text: t('Zuerst das Learning Agreement hochladen'), why: () => openSheet(<InfoSheet k="naechster-upload" />) };
    return null;
  };

  return (
    <Screen>
      <Hero eyebrow={t('Abroadly · Unterlagen')} title={t('Deine Unterlagen')} />
      <div className="mt-4 flex flex-col gap-4">
        <section className="flex gap-3 rounded-[20px] border-[1.5px] border-glow/55 bg-glow/8 p-4 shadow-[0_0_16px_rgba(94,226,168,0.18)]">
          <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-white/16 bg-white/12 text-glow-soft">
            <Icon name="info" size={17} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-[15.5px] font-semibold text-white">{t('Hochgeladen heißt nicht geprüft')}</h2>
            <p className="text-[13px] leading-[19px] text-white/78">
              {t('Der Status bestätigt nur den Upload. Die fachliche Prüfung und Anerkennung erfolgt separat durch die zuständige Stelle. Du sammelst deine Dokumente hier, musst sie aber noch bei der zuständigen Stelle einreichen.')}
            </p>
          </div>
        </section>

        <section className="glass flex flex-col gap-3 rounded-[24px] p-[18px]" aria-labelledby="pflicht-title">
          <p id="pflicht-title" className="flex items-baseline gap-2">
            <span className="text-[30px] font-light tracking-[-0.15px] text-white">{t('{n} von {max}', { n: uploadedCount, max: 4 })}</span>
            <span className="text-[13px] text-white/70">{t('Pflichtunterlagen hochgeladen')}</span>
          </p>
          <div className="h-[8px] w-full overflow-hidden rounded-[4px] bg-white/12" role="progressbar" aria-valuemin={0} aria-valuemax={4} aria-valuenow={uploadedCount} aria-label={t('Pflichtunterlagen')}>
            <div className="h-full bg-gradient-to-r from-forest to-glow shadow-[0_0_8px_rgba(94,226,168,0.5)] transition-[width] duration-700" style={{ width: `${(uploadedCount / 4) * 100}%` }} />
          </div>
          <p className="text-[12.5px] font-semibold text-glow">{t('{p} % vollständig', { p: Math.round((uploadedCount / 4) * 100) })}</p>
          {!complete ? (
            <>
              <p className="text-[13px] font-semibold text-white">
                {missing.length === 1 ? t('Diese 1 Unterlage fehlt noch') : t('Diese {n} Unterlagen fehlen noch', { n: missing.length })}
              </p>
              <ul className="flex flex-col gap-3">
                {missing.map((d) => (
                  <li key={d}>
                    <button type="button" onClick={() => document.getElementById('doc-' + d)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} className="flex cursor-pointer items-center gap-2 text-[13px] text-white/75 hover:text-white">
                      <span className="size-[6px] rounded-full bg-glow" />
                      {t(DOC_META[d].title)}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <PrimaryButton size="md" disabled={!complete} onClick={() => openSheet(<ReviewSheet />)}>
            {t('Bewerbung prüfen')}
          </PrimaryButton>
          {!complete ? <p className="text-[12px] text-white/55">{t('Verfügbar, sobald alle 4 Pflichtunterlagen hochgeladen sind.')}</p> : null}
        </section>

        {DOC_ORDER.map((d) => (
          <DocumentCard
            key={d}
            type={d}
            lock={lockFor(d)}
            onUpload={(file) => openSheet(<UploadSheet type={d} initialFile={file} onDone={afterUpload} />)}
            onRemove={() =>
              openSheet(
                <ConfirmSheet
                  title={t('Dokument entfernen?')}
                  text={t('Möchtest du „{file}“ entfernen? Der Upload-Status für {doc} wird zurückgesetzt.', { file: data.documents[d]?.fileName ?? '', doc: t(DOC_META[d].title) })}
                  confirmLabel={t('Entfernen')}
                  onConfirm={async () => {
                    const ok = await removeDocument(d);
                    if (ok) {
                      toast(tr('{name} wurde entfernt.', { name: tr(DOC_META[d].title) }));
                      track('document_removed', { type: d });
                    }
                    return ok;
                  }}
                />,
              )
            }
            onOpen={async () => {
              const url = await openDocument(d);
              const rec = data.documents[d];
              if (url && rec) {
                const r = await openFile(url, rec.fileName);
                if (r === 'failed') toast(t('Die Datei kann in dieser Ansicht nicht geöffnet werden.'), 'error');
              }
            }}
          />
        ))}

        <section className="glass flex flex-col gap-1 rounded-[24px] p-[18px]" aria-labelledby="vorlagen-title">
          <h2 id="vorlagen-title" className="text-[18px] font-semibold text-white">
            {t('Vorlagen')}
          </h2>
          <p className="text-[13px] text-white/60">{t('Zum Herunterladen und Ausfüllen')}</p>
          {TEMPLATES.map((tpl, i) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => openSheet(<TemplateSheet id={tpl.id} />)}
              className={cx('flex w-full cursor-pointer items-center gap-3 py-2 text-left', i < TEMPLATES.length - 1 && 'border-b border-white/10')}
            >
              <IconSlot icon="file" tone="white" className="bg-white/10" />
              <span className="flex-1 text-[15px] font-medium text-white">{t(tpl.title)}</span>
              <Icon name="download" size={20} className="text-glow" />
            </button>
          ))}
        </section>
      </div>
    </Screen>
  );
}

function DocumentCard({
  type,
  lock,
  onUpload,
  onRemove,
  onOpen,
}: {
  type: DocType;
  lock: { text: string; why: () => void } | null;
  onUpload: (file?: File) => void;
  onRemove: () => void;
  onOpen: () => void;
}) {
  const { data } = useUserData();
  const rec = data.documents[type];
  const meta = DOC_META[type];
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  return (
    <section id={'doc-' + type} className="glass flex scroll-mt-28 flex-col gap-3 rounded-[24px] p-[18px]" aria-labelledby={`doc-title-${type}`}>
      <div className="flex items-center gap-[6px]">
        <h2 id={`doc-title-${type}`} className="min-w-0 flex-1 text-[17px] font-semibold text-white">
          {t(meta.title)}
        </h2>
        <Tag>{t('Pflicht')}</Tag>
        <Tag tone={rec ? 'glow' : 'default'}>{rec ? t('Hochgeladen') : t('Fehlt')}</Tag>
      </div>
      <p className="text-[13px] leading-[19px] text-white/68">{t(meta.description)}</p>
      <p className="text-[12px] text-white/50">{t('PDF · maximal 5 MB')}</p>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onUpload(f);
        }}
      />
      {rec ? (
        <div className="flex flex-col gap-[10px] rounded-[16px] border border-white/10 bg-white/5 p-3">
          <button type="button" onClick={onOpen} className="flex cursor-pointer items-start gap-[10px] text-left" title={t('Datei öffnen')} aria-label={t('{file} öffnen', { file: rec.fileName })}>
            <IconSlot icon="file" />
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <span className="truncate text-[14px] font-semibold text-white hover:underline">{rec.fileName}</span>
              <span className="text-[12px] text-white/60">
                {formatFileSize(rec.size)} · {formatDateTime(rec.uploadedAt)} · {t('noch nicht fachlich geprüft')}
              </span>
            </span>
          </button>
          <div className="flex flex-wrap gap-2">
            <Chip onClick={() => input.current?.click()}>{t('Ersetzen')}</Chip>
            <Chip onClick={onRemove}>{t('Entfernen')}</Chip>
          </div>
        </div>
      ) : lock ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed border-white/25 bg-white/3 p-[18px] text-center">
          <span className="flex size-[40px] items-center justify-center rounded-[20px] bg-white/8 text-muted">
            <Icon name="lock" />
          </span>
          <p className="text-[13.5px] font-medium text-white/60">{lock.text}</p>
          <Chip onClick={lock.why}>{t('Warum?')}</Chip>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files?.[0];
            if (f) onUpload(f);
          }}
          className={cx(
            'flex flex-col items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed p-[18px] text-center transition-colors',
            drag ? 'border-glow bg-glow/10' : 'border-glow/45 bg-white/3',
          )}
        >
          <span className="flex size-[40px] items-center justify-center rounded-[20px] bg-glow/14 text-glow shadow-[0_0_14px_rgba(94,226,168,0.3)]">
            <Icon name="upload" size={20} />
          </span>
          <p className="text-[13.5px] font-medium text-white">{t('Datei hierher ziehen und ablegen')}</p>
          <Chip onClick={() => input.current?.click()}>{t('Datei auswählen')}</Chip>
        </div>
      )}
    </section>
  );
}
