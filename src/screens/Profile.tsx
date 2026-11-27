import { Icon } from '../components/Icon';
import { Screen, TopBar } from '../components/Layout';
import { cx, IconButton, IconSlot, InfoButton, PrimaryButton } from '../components/ui';
import { formatMonthYear } from '../lib/format';
import { useRouter } from '../lib/router';
import { MAX_FAVORITES } from '../lib/types';
import { AddUniversitySheet, ConfirmedSheet, ConfirmSheet, PersonalSheet, SelectionHelpSheet, StaySheet } from '../sheets/Sheets';
import { useUserData } from '../state/data';
import { useUi } from '../state/ui';

export function ProfileScreen() {
  const { data, moveFavorite, removeFavorite, confirmSelection, personalComplete } = useUserData();
  const { openSheet, toast } = useUi();
  const { navigate, back } = useRouter();
  const { favorites, profile } = data;
  const confirmed = profile.selectionConfirmed;

  const onConfirm = async () => {
    if (confirmed) return openSheet(<ConfirmedSheet />);
    if (!favorites.length) return toast('Füge zuerst mindestens eine Hochschule hinzu.', 'error');
    const ok = await confirmSelection();
    if (ok) openSheet(<ConfirmedSheet />);
  };

  const askRemove = (id: string, name: string) =>
    openSheet(
      <ConfirmSheet
        title="Favorit entfernen?"
        text={`Möchtest du ${name} aus deinen Favoriten entfernen?${confirmed && favorites[0]?.id === id ? ' Da es deine bestätigte erste Wahl ist, musst du deine Auswahl danach erneut bestätigen.' : ''}`}
        confirmLabel="Entfernen"
        onConfirm={() => removeFavorite(id)}
      />,
    );

  const bottom = (
    <>
      <PrimaryButton onClick={onConfirm} disabled={!confirmed && !favorites.length}>
        {confirmed ? 'Bestätigte Auswahl ansehen' : 'Auswahl bestätigen'}
      </PrimaryButton>
      <p className="flex items-center justify-center gap-2 text-[13px] text-white/60" role="status">
        <span className={cx('size-[8px] rounded-full', confirmed ? 'bg-glow shadow-[0_0_6px_rgba(94,226,168,0.8)]' : 'bg-white/40')} />
        {confirmed ? 'Auswahl bestätigt' : 'Noch nicht bestätigt'}
      </p>
    </>
  );

  return (
    <Screen
      topbar={<TopBar variant="back" pill="Profil" pillCurrent onLeading={() => back('start')} onHelp={() => navigate('infos')} onPill={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />}
      bottom={bottom}
    >
      <h1 className="text-[40px] font-light leading-[46px] tracking-[-0.4px] text-white">Profil</h1>
      <div className="h-5" />
      <div className="flex gap-3">
        <button type="button" onClick={() => openSheet(<PersonalSheet />)} className="glass flex min-w-0 flex-1 cursor-pointer items-center gap-[10px] rounded-[20px] p-[14px] text-left transition-colors hover:bg-white/10">
          <IconSlot icon="user" tone="white" />
          <span className="flex min-w-0 flex-col">
            <span className="text-[14px] font-semibold leading-[18px] text-white">
              Persönliche
              <br />
              Daten
            </span>
            {!personalComplete ? <span className="mt-1 text-[11.5px] font-semibold text-glow">Bitte ergänzen</span> : null}
          </span>
        </button>
        <button type="button" onClick={() => openSheet(<StaySheet />)} className="glass flex min-w-0 flex-1 cursor-pointer items-center gap-[10px] rounded-[20px] p-[14px] text-left transition-colors hover:bg-white/10">
          <IconSlot icon="pin" tone="white" />
          <span className="flex min-w-0 flex-col">
            <span className="text-[14px] font-semibold leading-[18px] text-white">
              Geplanter
              <br />
              Aufenthalt
            </span>
            <span className="sr-only">
              {profile.semester}, {formatMonthYear(profile.stayStart)} bis {formatMonthYear(profile.stayEnd)}
            </span>
          </span>
        </button>
      </div>
      <div className="h-[14px]" />

      <section className="glass flex flex-col rounded-[24px] px-5 pb-5 pt-[18px]" aria-labelledby="fav-title">
        <div className="flex items-center gap-[10px]">
          <h2 id="fav-title" className="flex-1 text-[18px] font-semibold text-white">
            Favoriten
          </h2>
          <InfoButton label="Hilfe bei der Auswahl" onClick={() => openSheet(<SelectionHelpSheet />)} />
          <span className="rounded-[12px] bg-glow/16 px-3 py-1 text-[12.5px] font-semibold text-glow">
            {favorites.length} von {MAX_FAVORITES}
          </span>
        </div>
        <div className="h-1" />
        <p className="text-[13px] text-white/60">Die oberste Hochschule ist deine erste Wahl · keine Zusage.</p>
        <div className="h-3" />
        {favorites.length ? (
          <ol className="flex flex-col gap-2">
            {favorites.map((f, i) => {
              const first = i === 0;
              return (
                <li
                  key={f.id}
                  className={cx(
                    'flex items-center gap-2 rounded-[18px] border px-3 py-[10px] transition-colors',
                    first ? 'border-glow/55 bg-white/10 shadow-[0_0_16px_rgba(94,226,168,0.25)]' : 'border-white/12 bg-white/5',
                  )}
                >
                  <span
                    className={cx(
                      'flex size-[32px] shrink-0 items-center justify-center rounded-[16px] text-[15px] font-bold',
                      first ? 'bg-glow text-ink shadow-[0_0_10px_rgba(94,226,168,0.5)]' : 'bg-white/10 text-white',
                    )}
                    aria-label={`Platz ${i + 1}`}
                  >
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-px">
                    <span className="truncate text-[17px] font-semibold text-white">{f.name}</span>
                    {f.location ? <span className="truncate text-[12px] text-white/60">{f.location}</span> : null}
                  </span>
                  <IconButton size={32} label={`${f.name} nach oben`} disabled={first} onClick={() => moveFavorite(f.id, -1)}>
                    <Icon name="arrow-up" />
                  </IconButton>
                  <IconButton size={32} label={`${f.name} nach unten`} disabled={i === favorites.length - 1} onClick={() => moveFavorite(f.id, 1)}>
                    <Icon name="arrow-down" />
                  </IconButton>
                  <IconButton size={32} label={`${f.name} entfernen`} onClick={() => askRemove(f.id, f.name)}>
                    <Icon name="x" />
                  </IconButton>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-[18px] border border-white/12 bg-white/5 px-4 py-5 text-center text-[13.5px] leading-[19px] text-white/70">
            Du hast noch keine Favoriten. Füge bis zu {MAX_FAVORITES} Wunschhochschulen hinzu und bringe sie in deine Wunschreihenfolge.
          </p>
        )}
        <div className="h-2" />
        <button
          type="button"
          disabled={favorites.length >= MAX_FAVORITES}
          onClick={() => openSheet(<AddUniversitySheet />)}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border border-dashed border-white/30 py-[14px] text-[14px] font-semibold text-glow transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name="plus" />
          {favorites.length >= MAX_FAVORITES ? 'Maximal 5 Favoriten' : 'Hochschule hinzufügen'}
        </button>
      </section>
    </Screen>
  );
}
