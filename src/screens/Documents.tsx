import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Layout';
import { Chip, cx, Hero, IconSlot, PrimaryButton, Tag } from '../components/ui';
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

  const lockFor = (t: DocType): { text: string; why: () => void } | null => {
    if (t === 'la' && !confirmed) return { text: 'Zuerst die Wunschhochschule bestätigen', why: () => openSheet(<InfoSheet k="erst-bestaetigen" />) };
    if (t === 'lang' && !data.documents.la) return { text: 'Zuerst das Learning Agreement hochladen', why: () => openSheet(<InfoSheet k="naechster-upload" />) };
    return null;
  };

  return (
    <Screen>
      <Hero eyebrow="Abroadly · Unterlagen" title="Deine Unterlagen" />
      <div className="mt-4 flex flex-col gap-4">
        <section className="flex gap-3 rounded-[20px] border-[1.5px] border-glow/55 bg-glow/8 p-4 shadow-[0_0_16px_rgba(94,226,168,0.18)]">
          <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-white/16 bg-white/12 text-glow-soft">
            <Icon name="info" size={17} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-[15.5px] font-semibold text-white">Hochgeladen heißt nicht geprüft</h2>
            <p className="text-[13px] leading-[19px] text-white/78">
              Der Status bestätigt nur den Upload. Die fachliche Prüfung und Anerkennung erfolgt separat durch die zuständige Stelle. Du sammelst deine Dokumente hier, musst sie aber noch bei der zuständigen Stelle einreichen.
            </p>
          </div>
        </section>

        <section className="glass flex flex-col gap-3 rounded-[24px] p-[18px]" aria-labelledby="pflicht-title">
          <p id="pflicht-title" className="flex items-baseline gap-2">
            <span className="text-[30px] font-light tracking-[-0.15px] text-white">{uploadedCount} von 4</span>
            <span className="text-[13px] text-white/70">Pflichtunterlagen hochgeladen</span>
          </p>
          <div className="h-[8px] w-full overflow-hidden rounded-[4px] bg-white/12" role="progressbar" aria-valuemin={0} aria-valuemax={4} aria-valuenow={uploadedCount} aria-label="Pflichtunterlagen">
            <div className="h-full bg-gradient-to-r from-forest to-glow shadow-[0_0_8px_rgba(94,226,168,0.5)] transition-[width] duration-700" style={{ width: `${(uploadedCount / 4) * 100}%` }} />
          </div>
          <p className="text-[12.5px] font-semibold text-glow">{Math.round((uploadedCount / 4) * 100)} % vollständig</p>
          {!complete ? (
            <>
              <p className="text-[13px] font-semibold text-white">
                Diese {missing.length} {missing.length === 1 ? 'Unterlage fehlt' : 'Unterlagen fehlen'} noch
              </p>
              <ul className="flex flex-col gap-3">
                {missing.map((t) => (
                  <li key={t}>
                    <button type="button" onClick={() => document.getElementById('doc-' + t)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} className="flex cursor-pointer items-center gap-2 text-[13px] text-white/75 hover:text-white">
                      <span className="size-[6px] rounded-full bg-glow" />
                      {DOC_META[t].title}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <PrimaryButton size="md" disabled={!complete} onClick={() => openSheet(<ReviewSheet />)}>
            Bewerbung prüfen
          </PrimaryButton>
          {!complete ? <p className="text-[12px] text-white/55">Verfügbar, sobald alle 4 Pflichtunterlagen hochgeladen sind.</p> : null}
        </section>

        {DOC_ORDER.map((t) => (
          <DocumentCard
            key={t}
            type={t}
            lock={lockFor(t)}
            onUpload={(file) => openSheet(<UploadSheet type={t} initialFile={file} onDone={afterUpload} />)}
            onRemove={() =>
              openSheet(
                <ConfirmSheet
                  title="Dokument entfernen?"
                  text={`Möchtest du „${data.documents[t]?.fileName}“ entfernen? Der Upload-Status für ${DOC_META[t].title} wird zurückgesetzt.`}
                  confirmLabel="Entfernen"
                  onConfirm={async () => {
                    const ok = await removeDocument(t);
                    if (ok) toast(`${DOC_META[t].title} wurde entfernt.`);
                    return ok;
                  }}
                />,
              )
            }
            onOpen={async () => {
              const url = await openDocument(t);
              const rec = data.documents[t];
              if (url && rec) {
                const r = await openFile(url, rec.fileName);
                if (r === 'failed') toast('Die Datei kann in dieser Ansicht nicht geöffnet werden.', 'error');
              }
            }}
          />
        ))}

        <section className="glass flex flex-col gap-1 rounded-[24px] p-[18px]" aria-labelledby="vorlagen-title">
          <h2 id="vorlagen-title" className="text-[18px] font-semibold text-white">
            Vorlagen
          </h2>
          <p className="text-[13px] text-white/60">Zum Herunterladen und Ausfüllen</p>
          {TEMPLATES.map((tpl, i) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => openSheet(<TemplateSheet id={tpl.id} />)}
              className={cx('flex w-full cursor-pointer items-center gap-3 py-2 text-left', i < TEMPLATES.length - 1 && 'border-b border-white/10')}
            >
              <IconSlot icon="file" tone="white" className="bg-white/10" />
              <span className="flex-1 text-[15px] font-medium text-white">{tpl.title}</span>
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
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  return (
    <section id={'doc-' + type} className="glass flex scroll-mt-28 flex-col gap-3 rounded-[24px] p-[18px]" aria-labelledby={`doc-title-${type}`}>
      <div className="flex items-center gap-[6px]">
        <h2 id={`doc-title-${type}`} className="min-w-0 flex-1 text-[17px] font-semibold text-white">
          {meta.title}
        </h2>
        <Tag>Pflicht</Tag>
        <Tag tone={rec ? 'glow' : 'default'}>{rec ? 'Hochgeladen' : 'Fehlt'}</Tag>
      </div>
      <p className="text-[13px] leading-[19px] text-white/68">{meta.description}</p>
      <p className="text-[12px] text-white/50">PDF · maximal 5 MB</p>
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
          <button type="button" onClick={onOpen} className="flex cursor-pointer items-start gap-[10px] text-left" title="Datei öffnen" aria-label={`${rec.fileName} öffnen`}>
            <IconSlot icon="file" />
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <span className="truncate text-[14px] font-semibold text-white hover:underline">{rec.fileName}</span>
              <span className="text-[12px] text-white/60">
                {formatFileSize(rec.size)} · {formatDateTime(rec.uploadedAt)} · noch nicht fachlich geprüft
              </span>
            </span>
          </button>
          <div className="flex flex-wrap gap-2">
            <Chip onClick={() => input.current?.click()}>Ersetzen</Chip>
            <Chip onClick={onRemove}>Entfernen</Chip>
          </div>
        </div>
      ) : lock ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed border-white/25 bg-white/3 p-[18px] text-center">
          <span className="flex size-[40px] items-center justify-center rounded-[20px] bg-white/8 text-muted">
            <Icon name="lock" />
          </span>
          <p className="text-[13.5px] font-medium text-white/60">{lock.text}</p>
          <Chip onClick={lock.why}>Warum?</Chip>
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
          <p className="text-[13.5px] font-medium text-white">Datei hierher ziehen und ablegen</p>
          <Chip onClick={() => input.current?.click()}>Datei auswählen</Chip>
        </div>
      )}
    </section>
  );
}
