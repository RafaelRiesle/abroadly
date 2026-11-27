import { useCallback } from 'react';
import { useRouter } from '../lib/router';
import { HinweisWunschSheet, InfoSheet, PersonalSheet } from '../sheets/Sheets';
import { useData, type StepKey } from './data';
import { useUi } from './ui';

let pendingScroll: string | null = null;
export function setPendingScroll(id: string) {
  pendingScroll = id;
}
export function takePendingScroll() {
  const s = pendingScroll;
  pendingScroll = null;
  return s;
}

/** Navigationslogik der vier Etappen (Checkliste, „Weiter arbeiten“, To-do „Jetzt erledigen“). */
export function useStepActions() {
  const { data, nextStep } = useData();
  const { openSheet } = useUi();
  const { navigate } = useRouter();

  const openStep = useCallback(
    (key: StepKey) => {
      if (!data) return;
      const confirmed = data.profile.selectionConfirmed;
      switch (key) {
        case 'personal':
          openSheet(<PersonalSheet />);
          break;
        case 'university':
          if (confirmed) navigate('profil');
          else openSheet(<HinweisWunschSheet />);
          break;
        case 'la':
          if (!confirmed) openSheet(<InfoSheet k="erst-bestaetigen" />);
          else {
            pendingScroll = 'doc-la';
            navigate('unterlagen');
          }
          break;
        case 'lang':
          if (!confirmed) openSheet(<InfoSheet k="erst-bestaetigen" />);
          else if (!data.documents.la) openSheet(<InfoSheet k="naechster-upload" />);
          else {
            pendingScroll = 'doc-lang';
            navigate('unterlagen');
          }
          break;
      }
    },
    [data, openSheet, navigate],
  );

  const continueWork = useCallback(() => {
    if (nextStep) openStep(nextStep.key);
    else navigate('profil');
  }, [nextStep, openStep, navigate]);

  return { openStep, continueWork };
}
