import type { Widen } from '../../types'
import type { Messages } from '../en'

export const history: Widen<Messages['history']> = {
  minutes: '{count} min',
  empty: {
    title: 'Brak treningów',
    text: 'Tu pojawią się ukończone treningi z seriami, objętością i rekordami.',
  },
  list: {
    deleted: 'Trening usunięty',
  },
  calendar: {
    label: 'Kalendarz',
    previous: 'Poprzedni miesiąc',
    next: 'Następny miesiąc',
    day: '{day}: {names}',
  },
  detail: {
    back: 'Historia',
    share: 'Udostępnij trening',
    editDetails: 'Zmień nazwę, datę i czas trwania',
    edit: 'Edytuj trening',
    doneEditing: 'Zakończ edycję',
    editShort: 'Edytuj',
    doneShort: 'Gotowe',
    repeat: 'Powtórz trening',
    saveAsTemplate: 'Zapisz jako szablon',
    delete: 'Usuń trening',
    deleteTitle: 'Usunąć ten trening?',
    cannotUndo: 'Tego nie da się cofnąć.',
    finishFirst: 'Najpierw zakończ albo odrzuć trwający trening.',
    openWorkout: 'Otwórz trening',
    viewTemplate: 'Zobacz szablon',
    copied: 'Trening skopiowany. Wklej go, gdzie chcesz.',
    shareFailed: 'Nie udało się udostępnić ani skopiować treningu.',
    notFound: 'Nie znaleziono treningu',
    goToWorkout: 'Przejdź do treningu',
    backToHistory: 'Wróć do historii',
    stillRunning: 'Ten trening wciąż trwa.',
  },
  edit: {
    label: 'Edytuj trening',
    name: 'Nazwa',
    started: 'Początek',
    minutes: 'Minuty',
    saveFailed: 'Nie udało się zapisać zmian. Spróbuj ponownie.',
    cancel: 'Anuluj',
    save: 'Zapisz',
  },
  exercise: {
    noSets: 'Brak ukończonych serii',
    rpe: 'RPE {value}',
  },
  extras: {
    menu: 'Opcje treningu',
    story: 'Obejrzyj relację z treningu',
    xp: 'Zdobyte XP',
    xpDialog: 'XP za {name}',
    close: 'Zamknij',
  },
  summary: {
    footer: 'Zapisane w GetStrong',
  },
}
