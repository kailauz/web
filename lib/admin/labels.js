/** Words of the statuses are the ones the reader sees in the app. */
export const STATUS = {
  submitted: ['Отправлено', 'quiet'], triage: ['На разборе', 'warn'], needs_info: ['Нужны подробности', 'warn'], confirmed: ['Подтверждено', 'info'],
  in_progress: ['В работе', 'info'], fixed: ['Исправлено', 'good'], verification: ['Ждёт проверки', 'warn'], closed: ['Закрыто', 'quiet'],
  new: ['Новая идея', 'info'], considering: ['Рассматривается', 'info'], planned: ['Запланировано', 'info'], shipped: ['Выпущено', 'good'], not_planned: ['Не запланировано', 'quiet'],
};
export const STATUSES = {
  bug: ['submitted', 'triage', 'needs_info', 'confirmed', 'in_progress', 'fixed', 'verification', 'closed'],
  idea: ['new', 'needs_info', 'considering', 'planned', 'in_progress', 'shipped', 'not_planned'],
  mail: ['submitted', 'triage', 'closed'],
};
export const KIND = { bug: 'ошибка', idea: 'идея', mail: 'письмо', team: 'сообщение' };
export const BOOK_STATUS = { catalog: ['В каталоге', 'good'], unverified: ['На проверке', 'warn'], private: ['Личная', 'quiet'], hidden: ['Скрыта', 'bad'] };
export const ROLE = { owner: 'Владелец', moderator: 'Модератор', support: 'Поддержка' };
/** The words; which role has the right comes from the API. */
export const RIGHTS = [
  ['tickets', 'Отвечать на обращения'], ['books', 'Проверять и править книги'], ['merge', 'Объединять и удалять книги'], ['reports', 'Решать жалобы'],
  ['emails', 'Видеть почту читателей'], ['accounts', 'Удалять аккаунты'], ['team', 'Управлять командой'],
];
export const LANGUAGES = [['ru', 'Русский'], ['en', 'Английский']];
export const SECTION = { '': 'Сегодня', inbox: 'Обращения', check: 'Проверка книг', reports: 'Жалобы', readers: 'Читатели', books: 'Книги', service: 'Сервис', log: 'Журнал', team: 'Команда' };
const forms = new Intl.PluralRules('ru');
/** The word alone: it stands under its number. */
export const word = (count, one, few, many) => ({ one, few })[forms.select(count)] || many;
/** plural(5, 'читатель', 'читателя', 'читателей') → «5 читателей». */
export const plural = (count, ...words) => `${number(count)} ${word(count, ...words)}`;
/** «Юлия, Антон и Ольга». */
export const listed = (names) => new Intl.ListFormat('ru').format(names);
export const number = (value) => value.toLocaleString('ru-RU').replace(/\s/g, '\u00A0');

const sameDay = (a, b) => a.toDateString() === b.toDateString();
/** «Сегодня», «Вчера» or nothing. */
function near(date) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return sameDay(date, new Date()) ? 'Сегодня' : sameDay(date, yesterday) ? 'Вчера' : null;
}
/** «22 дек.», with the year when it is another one; `words` allows «Сегодня» and «Вчера». */
export function day(value, words = false) {
  const date = new Date(value);
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return (words && near(date)) || date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year }).replace(' г.', '');
}
/** «24 декабря», with the year when it is another one. */
export function dayFull(value) {
  const date = new Date(value);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }).replace(' г.', '');
}
/** «Декабрь 2026». */
export const monthName = (date) => { const name = date.toLocaleDateString('ru-RU', { month: 'long' }); return `${name[0].toUpperCase()}${name.slice(1)} ${date.getFullYear()}`; };
export const clock = (value) => new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
/** «14:20» today, then «Вчера», then the date. */
export const short = (value) => (near(new Date(value)) === 'Сегодня' ? clock(value) : day(value, true));
/** «Сегодня, 14:20», «Вчера, 19:20», «22 дек., 10:00». */
export const when = (value) => `${day(value, true)}, ${clock(value)}`;
