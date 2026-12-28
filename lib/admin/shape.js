import { day, dayFull, number, plural, short, when } from './labels';

/** The API's answers in the words and shapes the screens show. */
const DAY = 86_400_000;
const daysAgo = (at) => (at ? Math.floor((Date.now() - new Date(at)) / DAY) : Infinity);
export const low = (text) => text.charAt(0).toLowerCase() + text.slice(1);

/** «ждёт 3 часа». */
function waited(at) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(at)) / 60_000));
  if (minutes < 60) return `ждёт ${plural(minutes, 'минуту', 'минуты', 'минут')}`;
  if (minutes < 60 * 24) return `ждёт ${plural(Math.round(minutes / 60), 'час', 'часа', 'часов')}`;
  return `ждёт ${plural(Math.round(minutes / 60 / 24), 'день', 'дня', 'дней')}`;
}

/** The questions of the app's own form (feedback.fields in the app's texts). */
const QUESTIONS = {
  bug: [['attempted', 'Что вы пытались сделать?'], ['actual', 'Что произошло?'], ['expected', 'Чего вы ожидали?'], ['reproduction_steps', 'Шаги воспроизведения']],
  idea: [['problem', 'Какую проблему нужно решить?'], ['context', 'Когда она возникает?'], ['current_workaround', 'Текущий обход'], ['beneficiaries', 'Кому это будет полезно?'], ['proposed_solution', 'Предлагаемое решение']],
};
const FREQUENCY = { always: 'Всегда', sometimes: 'Иногда', once: 'Один раз', cannot_reproduce: 'Не повторяется' };
const IMPACT = { unusable: 'Невозможно пользоваться', core_flow_broken: 'Сломан основной сценарий', workaround: 'Есть обход', disruptive: 'Сильно мешает', visual: 'Только визуально' };
export function ticketOf(row, team) {
  const asked = {
    from: 'reader', at: when(row.created_at),
    report: QUESTIONS[row.kind].map(([key, label]) => [label, [row.content[key]].flat().filter(Boolean).join('\n')]).filter(([, text]) => text),
    text: [FREQUENCY[row.content.frequency], IMPACT[row.content.impact]].filter(Boolean).join(' · '), image: row.screenshot && 'screenshot',
  };
  const talk = row.entries.map((entry) => ({ from: !entry.staff ? 'reader' : team.some((one) => one.id === entry.staff_id) ? entry.staff_id : 'team', name: entry.author, text: entry.text, note: entry.note, image: entry.image && entry.id, at: when(entry.at) }));
  const said = row.entries.filter((entry) => !entry.note).at(-1);
  return {
    id: row.number, kind: row.kind, title: row.title, reader: row.reader_id, email: row.reader_name || 'Аккаунт удалён', status: row.status, urgent: ['blocker', 'critical'].includes(row.severity),
    assignee: row.assignee_id, unread: row.unread, waiting: row.waiting_since && waited(row.waiting_since), since: row.waiting_since, at: short(said?.at || row.created_at), opened: low(when(row.created_at)),
    similar: row.similar, mergedInto: row.merged_into, messages: row.content.from_team ? talk : [asked, ...talk], fromTeam: Boolean(row.content.from_team),
  };
}

const PHONE = { ios: 'iPhone', android: 'Android' };
const STORE = { app_store: 'App Store', google_play: 'Google Play', gift: 'подарок' };
const SIGN_IN = { apple: 'Apple', google: 'Google', email: 'почта' };
export const readerOf = (row) => ({
  id: row.id, name: row.name, handle: row.handle && `@${row.handle}`, email: row.email, books: row.books, finished: row.finished, reviews: row.reviews, shelves: row.shelves,
  joined: day(row.joined_at), joinedDays: daysAgo(row.joined_at), seen: row.seen_at ? day(row.seen_at, true) : '–', seenDays: daysAgo(row.seen_at), seenAt: new Date(row.seen_at || 0).getTime(), joinedAt: new Date(row.joined_at).getTime(),
  app: row.platform ? `${PHONE[row.platform]} · ${row.build}` : '–', build: row.build ? `1.0 (${row.build})` : '–',
  phone: row.os ? row.os.replace(/^ios/i, 'iOS').replace(/^android/i, 'Android') : PHONE[row.platform] || '–', notifications: row.notifications,
  signIn: row.sign_in.map((one) => SIGN_IN[one] || one).join(', ') || '–', language: languageName(row.language),
  plus: row.plus && { source: row.plus.platform === 'gift' ? 'gift' : 'store', store: STORE[row.plus.platform], until: row.plus.until && dayFull(row.plus.until), renews: row.plus.renews },
  restricted: row.restricted, hidden: row.hidden, publicProfile: row.public, deleting: row.deleting_at && day(row.deleting_at),
  added: row.added ? `${plural(row.added, 'книга добавлена', 'книги добавлено', 'книг добавлено')}, ${plural(row.added_verified, 'подтверждена', 'подтверждены', 'подтверждено')}` : null,
});
const HAPPENED = {
  joined: () => ['Регистрация'], ticket: (row) => ['Обращение', row.text], review: (row) => ['Отзыв', row.text],
  import: (row) => ['Импорт библиотеки', plural(row.count || 0, 'книга', 'книги', 'книг')], plus: (row) => ['Kailauz Plus', STORE[row.text]],
};
export const eventOf = (row) => { const [title, text] = HAPPENED[row.kind](row); return { title, text, at: short(row.at) }; };

export const languageName = (code) => {
  if (!code || code === 'und') return 'Не указан';
  const name = new Intl.DisplayNames('ru', { type: 'language' }).of(code);
  return name[0].toUpperCase() + name.slice(1);
};
const SOURCE = { openlibrary: 'Open Library', fantlab: 'Фантлаб', google: 'Google Books', google_books: 'Google Books', wikidata: 'Wikidata', openlibrary_covers: 'Обложки Open Library', fantlab_covers: 'Обложки Фантлаб', google_covers: 'Обложки Google', goodreads: 'Goodreads', livelib: 'LiveLib', reader: 'Читатель', import: 'Импорт', staff: 'Команда' };
const editionName = (edition) => [[edition.publisher, edition.year].filter(Boolean).join(', '), edition.pages && `${edition.pages} стр.`].filter(Boolean).join(' · ') || 'Издание';
/** `line` and `about` are for the list on the card of the book, `name` and `note` for the places where editions stand beside each other. */
const editionOf = (edition) => ({
  ...edition, line: editionName(edition), about: [edition.isbn && `ISBN ${edition.isbn}`, edition.main && 'основное', edition.by_reader && 'добавил читатель'].filter(Boolean).join(' · '),
  name: [edition.publisher, edition.year].filter(Boolean).join(', ') || 'Издание', note: [edition.pages && `${edition.pages} стр.`, plural(edition.readers, 'читатель', 'читателя', 'читателей')].filter(Boolean).join(' · '),
});
const EDITED = { title: 'название', author: 'автор', published_year: 'год', page_count: 'число страниц', language_code: 'язык', genres: 'жанры', description: 'описание', cover_url: 'обложка' };
/** «Исправлено: число страниц», «Было 325, стало 352 · Оля». */
function editOf({ action, who, at, before, after }) {
  const fields = before && after ? Object.keys(EDITED).filter((key) => key in after) : [];
  const plain = fields.length === 1 && ['title', 'author', 'published_year', 'page_count'].includes(fields[0]) && fields[0];
  return { at, title: action === 'Книга исправлена' && fields.length ? `Исправлено: ${fields.map((key) => EDITED[key]).join(', ')}` : action, text: [plain && `Было ${before[plain] ?? 'пусто'}, стало ${after[plain] ?? 'пусто'}`, who].filter(Boolean).join(' · ') };
}
/** `full` cards come with everything the editor needs; a row of the list has none of it yet. */
export const sourceName = (id) => SOURCE[id];
export const bookOf = (row) => ({
  id: row.id, title: row.title, author: row.author || '', year: row.year, pages: row.pages, readers: row.readers, source: SOURCE[row.source] || '–', status: row.status, cover: row.cover,
  language: row.language, genres: row.genres, addedBy: row.added_by, addedAt: low(short(row.created_at)),
  full: Boolean(row.editions), isbn: row.isbn || '', description: row.description || '', reads: row.reads, reviews: row.reviews, similar: row.similar,
  series: row.series ? [row.series.title, row.series.position].filter(Boolean).join(', ') : '',
  editions: (row.editions || []).map(editionOf),
  history: [...(row.edits || []).map(editOf), ...(row.history || []).map((step) => ({ title: `Данные из ${SOURCE[step.source]}`, at: step.at }))]
    .sort((a, b) => new Date(b.at) - new Date(a.at)).map((step) => [step.title, step.text, short(step.at)]),
});

const ABOUT = { data: 'Данные книги', duplicate: 'Дубль', rules: 'Нарушает правила', edition: 'Издание', description: 'Описание' };
const editionLine = (edition) => [editionName(edition), edition.isbn && `ISBN ${edition.isbn}`].filter(Boolean).join(' · ');
export const proposalOf = (row, senders) => ({ id: row.id, type: row.type, book: row.book_id, by: row.by, at: low(short(row.at)), about: row.type === 'edition' ? 'Новое издание' : ABOUT[row.kind], comment: row.comment, kind: row.kind,
  fields: row.type === 'description' ? [['description', 'О книге', '', row.description, true]] : [], edition: row.type === 'edition' ? row.edition : null,
  // What a report is about, when it is one part of the book.
  subject: row.type !== 'fix' ? null : row.edition ? ['Издание', editionLine(row.edition)] : row.description ? ['О книге', row.description] : null,
  score: scoreOf(senders.find((one) => one.id === row.by)),
});
const scoreOf = (row) => row && `Принято ${row.accepted} из ${plural(row.decided, 'исправления', 'исправлений', 'исправлений')}`;
/** «352 стр., 1966». */
export const sourceOf = (row) => `${SOURCE[row.source]} ${[row.pages && `${number(row.pages)} стр.`, row.year].filter(Boolean).join(', ')}`;
export const duplicateOf = (row) => ({ id: `${row.a}_${row.b}`, a: row.a, b: row.b, why: row.same_author ? 'Совпали автор и название' : 'Разные имена автора' });
const DECIDED = { hide: 'hide', dismiss: 'keep', spoiler: 'spoiler', unlist: 'unlist' };
export const reportOf = ({ about, ...row }) => ({
  id: row.id, type: row.type, book: row.book_id, author: row.author_id, by: row.by, name: row.author || 'Аккаунт удалён', reason: row.reasons.join('. '), short: row.reasons[0], at: low(when(row.at)), text: row.text || '',
  earlier: row.earlier, hidden: row.hidden, decision: DECIDED[row.resolution], about,
});
/** «Отзыв на «Пиранези»»: what was reported, in the list and among what waits today. */
export const reportTitle = ({ type, about, name }, book) => ({
  review: () => `Отзыв на «${book?.title}»`, comment: () => (about.shelf ? 'Комментарий к полке' : 'Комментарий к отзыву'), shelf: () => `Полка «${about.name}»`, profile: () => `Профиль ${name}`,
  club: () => `Клуб «${about.name}»`, club_message: () => `Сообщение в клубе «${about.club}»`,
})[type]();

const LED = { female: 'стала ведущей', male: 'стал ведущим' };
const NAMED = { female: 'Назначила', male: 'Назначил' };
const CLOSED = { creator: 'Закрыл создатель', account: 'Создатель удаляет аккаунт', team: 'Закрыла команда' };
const ANSWERED = { hide: 'Клуб закрыт', unlist: 'Убран из поиска', dismiss: 'Правила не нарушены' };
/** What happened in a club that the team may know of; nothing of its talk. */
export function clubOf(row) {
  const { creator } = row, reported = (one) => plural(one.count, 'читатель', 'читателя', 'читателей');
  // Whoever leads the club now named only those who came to it later.
  const by = (lead) => creator && NAMED[creator.gender] && (!creator.since || lead.since > creator.since) ? `${NAMED[creator.gender]} ${creator.name}` : null;
  const events = [
    ...row.reports.map((one) => ({ on: one.at, title: 'Пожаловались на клуб', text: `${one.reasons.join('. ')} · ${reported(one)}` })),
    ...row.chosen.map((one) => ({ on: one.at, title: 'Выбрали книгу', text: `${one.title}, до ${dayFull(`${one.finish_on}T12:00:00`)}` })),
    ...row.leads.map((one) => ({ on: one.since, title: LED[one.gender] ? `${one.name} ${LED[one.gender]}` : `Новый ведущий: ${one.name}`, text: by(one) })),
    row.closed_at && { on: row.closed_at, title: 'Клуб закрыт', text: CLOSED[row.closed_by] },
    creator?.since && { on: creator.since, title: 'Сменился создатель', text: creator.name },
    { on: row.created_at, title: 'Клуб создан', text: creator && !creator.since ? creator.name : null },
  ].filter(Boolean).sort((a, b) => new Date(b.on) - new Date(a.on));
  return {
    ...row, kind: row.open ? 'Открытый клуб' : 'Закрытый клуб', language: languageName(row.language), created: dayFull(row.created_at), byTeam: row.closed_by === 'team', complaints: row.reports.reduce((sum, one) => sum + one.count, 0), events: events.map((one) => ({ ...one, at: short(one.on) })),
    reports: row.reports.map((one) => ({ title: one.reasons.join('. '), text: `${ANSWERED[one.resolution] || 'Открыта'} · ${reported(one)}`, at: day(one.at, true) })),
  };
}

const FROM = { csv: 'Файл CSV', photo: 'Фото полки', barcode: 'Штрихкоды' };
const IMPORT = { completed: ['Готово', 'good'], review: ['Ждёт читателя', 'warn'], failed: ['Не прочитали файл', 'bad'] };
/** «$0,32»; a sum below ten cents keeps the tenths of a cent, or a cheap call would read «$0,00». */
const money = (microusd) => `$${(microusd / 1e6).toFixed(microusd > 0 && microusd < 100_000 ? 3 : 2).replace('.', ',')}`;
const AI_FOR = { import: 'Импорт библиотек', recommendations: 'ИИ-подбор книг', books: 'Проверка книг', scripts: 'Скрипты', tests: 'Тесты при разработке' };
const PART = { recommendations: 'Рекомендации', catalog: 'Каталог книг', imports: 'Импорты', readers: 'Данные читателей' };
/** «gpt-5.4-mini-2026-03-17» → «gpt-5.4-mini». */
const modelName = (model) => model.replace(/-\d{4}-?\d{2}-?\d{2}$/, '');
function aiOf({ features, own, days, spenders, readers_daily, staff_daily }) {
  const today = (...names) => features.filter((one) => names.includes(one.feature)).reduce((sum, one) => sum + one.today_microusd, 0);
  const limit = (name, used, daily) => [name, `${money(used)} из ${money(daily)}`, Math.min(100, Math.round((used / daily) * 100))];
  return {
    features: Object.keys(AI_FOR).map((id) => features.find((one) => one.feature === id) || { feature: id, calls: 0, microusd: 0, today_microusd: 0 })
      .map((one) => [AI_FOR[one.feature], one.model ? modelName(one.model) : '–', ...(one.feature === 'tests' ? ['–', '–'] : [number(one.calls), one.calls ? money(one.microusd / one.calls) : '–']), money(one.today_microusd), money(one.microusd)])
      .concat([['Подборки «Для вас»', own.weekly], ['Подборки по настроению', own.mood], ['Похожие книги', own.similar]].map(([name, done]) => [name, 'Свой алгоритм', number(done), money(0), money(0), money(0)])),
    limits: [limit('Читатели сегодня', today('import', 'recommendations'), readers_daily), limit('Команда сегодня', today('books'), staff_daily)],
    // The server's days are Moscow's: the first is today there, whatever day it is for whoever looks.
    days: days.map((one, index) => [['Сегодня', 'Вчера'][index] || day(`${one.day}T12:00:00`), one.calls, money(one.microusd)]),
    spenders: spenders.map((one) => [one.tests ? AI_FOR.tests : one.scripts ? AI_FOR.scripts : one.name || 'Удалённый аккаунт', one.staff ? 'Команда' : 'Читатель', one.tests ? '–' : number(one.calls), money(one.microusd)]),
  };
}
/** «312 МБ», «1,4 ГБ». */
const size = (bytes) => (bytes < 1024 ** 3 ? `${Math.round(bytes / 1024 ** 2)} МБ` : `${String(Math.round((bytes / 1024 ** 3) * 10) / 10).replace('.', ',')} ГБ`);
function sourceState(row) {
  if (!row.enabled) return ['Выключен', 'bad'];
  if (row.used >= row.daily) return ['До завтра', 'warn'];
  return row.rest_until ? [`До ${short(row.rest_until)}`, 'warn'] : ['Работает', 'good'];
}
export function serviceOf(row) {
  const google = row.sources.find((one) => one.source === 'google');
  const { database, covers, mails } = row.quotas;
  const meter = (name, { used, limit }, text) => [name, text, Math.min(100, Math.round((used / limit) * 100))];
  return {
    sources: row.sources.map((one) => [SOURCE[one.source], one.used, one.daily, one.queue, ...sourceState(one), {
      readers: one.reader_used, week: number(one.week_requests),
      note: [one.week_books && plural(one.week_books, 'книга', 'книги', 'книг'), one.week_failed && plural(one.week_failed, 'ошибка', 'ошибки', 'ошибок')].filter(Boolean).join(', ') }]),
    imports: row.imports.map((one) => [one.id, one.reader, FROM[one.from] || 'Текст', one.books, one.unknown, ...(IMPORT[one.status] || ['Идёт', 'info'])]),
    ai: aiOf(row.ai), parts: row.tables.map((one) => [PART[one.part], size(one.bytes)]),
    failed: row.failed_imports, lastImport: row.last_import_at,
    limits: [
      ['base', meter('База', database, `${size(database.used)} из ${size(database.limit)}`)],
      covers && ['covers', meter('Обложки', covers, `${size(covers.used)} из ${size(covers.limit)}`)],
      ['mails', meter('Письма сегодня', mails, `${mails.used} из ${mails.limit}`)],
      google && ['google', meter('Поиск Google Books', { used: google.used, limit: google.daily }, `${google.used} из ${google.daily}`)],
      // No monthly limit is set anywhere, so there is nothing to fill the bar against.
      ['ai', [`ИИ за ${new Date().toLocaleDateString('ru-RU', { month: 'long' })}`, money(row.ai_microusd), null]],
    ].filter(Boolean),
    stuck: [
      row.stuck_picks > 0 && ['Подборки «Для вас»', plural(row.stuck_picks, 'читатель', 'читателя', 'читателей')],
      row.stuck_changes > 0 && ['Изменения в библиотеке', plural(row.stuck_changes, 'изменение', 'изменения', 'изменений')],
    ].filter(Boolean),
    nightly: [
      row.neighbors_at && ['Похожие книги', `${plural(row.neighbors, 'книга', 'книги', 'книг')} за ночь`, short(row.neighbors_at)],
      row.release_at && ['Подборки «Для вас»', null, short(row.release_at)],
      row.deletions > 0 && ['Удаление аккаунтов', `${plural(row.deletions, 'аккаунт', 'аккаунта', 'аккаунтов')} через ${plural(Math.max(0, 30 - daysAgo(row.deletion_requested_at)), 'день', 'дня', 'дней')}`, null],
    ].filter(Boolean),
    readToday: row.read_today, booksToday: row.books_today,
  };
}
