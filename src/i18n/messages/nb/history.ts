import type { Widen } from '../../types'
import type { Messages } from '../en'

export const history: Widen<Messages['history']> = {
  minutes: '{count} min',
  empty: {
    title: 'Ingen økter ennå',
    text: 'Fullførte økter dukker opp her med sett, volum og rekorder.',
  },
  list: {
    deleted: 'Økten er slettet',
  },
  calendar: {
    label: 'Kalender',
    previous: 'Forrige måned',
    next: 'Neste måned',
    day: '{day}: {names}',
  },
  detail: {
    back: 'Historikk',
    share: 'Del økta',
    editDetails: 'Endre navn, dato og varighet',
    edit: 'Rediger økta',
    doneEditing: 'Ferdig med å redigere',
    editShort: 'Rediger',
    doneShort: 'Ferdig',
    repeat: 'Gjenta økta',
    saveAsTemplate: 'Lagre som mal',
    delete: 'Slett økta',
    deleteTitle: 'Slette denne økta?',
    cannotUndo: 'Dette kan ikke angres.',
    finishFirst: 'Fullfør eller forkast økta du er i gang med først.',
    openWorkout: 'Åpne økta',
    viewTemplate: 'Vis malen',
    copied: 'Økta er kopiert. Lim den inn hvor du vil.',
    shareFailed: 'Klarte ikke å dele eller kopiere økta.',
    notFound: 'Fant ikke økta',
    goToWorkout: 'Gå til økta',
    backToHistory: 'Tilbake til historikken',
    stillRunning: 'Denne økta pågår fortsatt.',
  },
  edit: {
    label: 'Rediger økta',
    name: 'Navn',
    started: 'Startet',
    minutes: 'Minutter',
    saveFailed: 'Klarte ikke å lagre endringene. Prøv igjen.',
    cancel: 'Avbryt',
    save: 'Lagre',
  },
  exercise: {
    noSets: 'Ingen fullførte sett',
    rpe: 'RPE {value}',
  },
  extras: {
    menu: 'Valg for økta',
    story: 'Se historien fra økta',
    xp: 'Opptjent XP',
    xpDialog: 'XP for {name}',
    close: 'Lukk',
  },
  summary: {
    footer: 'Logget med GetStrong',
  },
}
