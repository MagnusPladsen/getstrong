import type { Widen } from '../../types'
import type { Messages } from '../en'

export const feedback: Widen<Messages['feedback']> = {
  title: 'Wyślij opinię',
  back: 'Ustawienia',
  intro: 'Znalazłeś błąd albo czegoś ci brakuje? Napisz, a przyjrzymy się temu. Możesz też napisać na',
  kindPicker: 'Rodzaj opinii',
  kinds: {
    feature: { label: 'Brakuje funkcji', prompt: 'Czego brakuje?', placeholder: 'Co GetStrong ma umieć?' },
    bug: { label: 'Błąd', prompt: 'Co się stało?', placeholder: 'Co zrobiłeś i co poszło nie tak?' },
    other: { label: 'Inne', prompt: 'Twoja wiadomość', placeholder: 'Cokolwiek chcesz przekazać' },
  },
  sentWithAccount: 'Wyślemy z adresem z twojego konta, {email}, żeby móc odpisać.',
  yourEmail: 'Twój e-mail',
  emailOptional: '(opcjonalnie, żebyśmy mogli odpisać)',
  send: 'Wyślij',
  sending: 'Wysyłam…',
  sent: {
    title: 'Dzięki za opinię',
    body: 'Czytamy każdą wiadomość. Jeśli zostawiłeś e-mail, możesz dostać odpowiedź.',
    back: 'Wróć do profilu',
  },
  errors: {
    offline: 'Jesteś offline. Wyślij ponownie, gdy będziesz mieć połączenie.',
    unavailable: 'Opinie nie działają w tej wersji.',
    failed: 'Nie udało się wysłać. Spróbuj później.',
  },
}
