import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { bookOf, duplicateOf, proposalOf, readerOf, reportOf, serviceOf, ticketOf } from './shape';

/**
 * All data of the admin goes through this one place and comes from the API. The catalog is too big to hold: `books` keeps only the cards
 * the screens asked for. A change is saved first, then the lists it touched come anew.
 */
const REFRESH_MS = 30_000;
const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

/** Each list: where it comes from, what it adds to the data, and the right without which it is not asked for. */
const LISTS = {
  team: ['team', ({ members }) => ({ members })],
  tickets: ['tickets', ({ tickets }) => ({ rows: tickets })],
  templates: ['templates', ({ templates }) => ({ templates })],
  readers: ['readers', ({ readers }) => ({ readers: readers.map(readerOf) })],
  genres: ['books/genres', ({ genres }) => ({ genres })],
  /** How many books lack what; the API goes over the whole catalog, so only «Книги» asks. */
  counts: ['books/summary', ({ counts }) => ({ counts })],
  /** What waits in «Проверка книг»; `added` are the ids of the new books. */
  checks: ['checks', ({ books, proposals, senders }, data) => ({
    added: books.filter((book) => book.status === 'unverified').map((book) => book.id), proposals: proposals.map((row) => proposalOf(row, senders)), books: withBooks(data.books, books.map(bookOf)),
  }), 'books'],
  /** The first of the pairs, `pairs` counts them all. The API looks through the whole catalog for them, so they are asked for apart. */
  duplicates: ['checks/duplicates', ({ books, duplicates, total }, data) => ({ duplicates: duplicates.map(duplicateOf), pairs: total, books: withBooks(data.books, books.map(bookOf)) }), 'books'],
  reports: ['reports', ({ books, reports }, data) => ({ reports: reports.map(reportOf), books: withBooks(data.books, books.map(bookOf)) }), 'reports'],
};
const NOTHING = { members: [], rows: [], templates: [], readers: [], counts: null, genres: [], added: [], proposals: [], duplicates: [], pairs: 0, reports: [], books: [], failed: [] };
/** [name, answer] of each list; an error stands in the place of its answer. */
const ask = (names) => Promise.all(names.map((name) => api('GET', LISTS[name][0]).then((answer) => [name, answer], (error) => [name, error])));
/** `failed` names the lists that never came: a later failure leaves what is known. */
const withAnswers = (data, answers) => answers.reduce((now, [name, answer]) => {
  const others = now.failed.filter((one) => one !== name);
  if (!(answer instanceof Error)) return { ...now, ...LISTS[name][1](answer, now), failed: others };
  return name === 'duplicates' && !now.duplicates ? { ...now, failed: [...others, name] } : now;
}, data);
const mayOf = ({ me, rights }) => (right) => !right || rights[right].includes(me.role);

/** What the first page does not wait for. */
const LATER = ['duplicates', 'counts'];
/** Everything the pages need first, asked for at once with who the person is: a list they may not see is refused and dropped. */
export async function loadAdmin() {
  const asked = ask(Object.keys(LISTS).filter((name) => !LATER.includes(name)));
  const who = await api('GET', 'me'), may = mayOf(who);
  const answers = (await asked).filter(([name]) => may(LISTS[name][2])), names = answers.map(([name]) => name);
  const out = answers.find(([, answer]) => answer.status === 401);
  if (out) throw out[1];
  // null: the pairs are on their way.
  return { ...who, data: withAnswers({ ...NOTHING, failed: names, duplicates: may('books') ? null : [] }, answers) };
}

/** Adds cards that came from the API; a row of a list renews the whole card known before, but not what only the whole card has. */
const ROW = ['title', 'author', 'year', 'pages', 'readers', 'source', 'status', 'cover', 'language', 'genres'];
function withBooks(known, came) {
  const next = new Map(known.map((item) => [item.id, item]));
  for (const book of came) {
    const old = next.get(book.id);
    next.set(book.id, book.full || !old?.full ? book : { ...old, ...Object.fromEntries(ROW.map((key) => [key, book[key]])) });
  }
  return [...next.values()];
}

export function AdminProvider({ start, children }) {
  const { me, rights } = start;
  const [data, setData] = useState(start.data);
  /** null until it came, `{ problem }` when it did not. */
  const [service, setService] = useState(null);
  const loadedAt = useRef(Date.now());
  const justLoaded = useCallback(() => Date.now() - loadedAt.current < REFRESH_MS, []);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const keepBooks = useCallback((rows) => { const came = rows.map(bookOf); setData((current) => ({ ...current, books: withBooks(current.books, came) })); return came; }, []);

  /** Calls the API and says how it went; `true` when it worked. */
  const act = useCallback(async (method, path, { body, done } = {}) => {
    try {
      await api(method, path, body);
    } catch (error) {
      setToast(error.message);
      return false;
    }
    if (done) setToast(done);
    return true;
  }, []);
  /** The numbers of the catalog are on the page. */
  const counting = useRef(false);
  /** These lists anew; `quiet` says nothing of a failure. */
  const reload = useCallback(async (names, quiet) => {
    const answers = await ask(names), bad = answers.find(([, answer]) => answer instanceof Error);
    setData((current) => withAnswers(current, answers));
    if (bad && !quiet) setToast(bad[1].message);
  }, []);
  /** After a change of these books: the queues, the numbers and one open card come anew; other cards are asked for when they are opened. `pairs`: the possible duplicates may have changed too. */
  const reloadBooks = useCallback(async (ids = [], { pairs } = {}) => {
    const may = mayOf({ me, rights });
    const [answers, one] = await Promise.all([
      ask([counting.current && 'counts', 'checks', pairs && 'duplicates', 'reports'].filter((name) => name && may(LISTS[name][2]))), ids.length === 1 ? api('GET', `books/${ids[0]}`).catch(() => null) : null,
    ]);
    setData((current) => {
      const next = withAnswers({ ...current, books: current.books.map((book) => ({ ...book, full: false })) }, answers);
      return one ? { ...next, books: withBooks(next.books, [bookOf(one.book)]) } : next;
    });
    const bad = answers.find(([, answer]) => answer instanceof Error);
    if (bad) setToast(bad[1].message);
  }, [me, rights]);
  /** «Книги» is open: the numbers come and stay fresh until it closes. */
  const watchCounts = useCallback(() => { counting.current = true; reload(['counts'], true); return () => { counting.current = false; }; }, [reload]);
  /** A genre the directory has not; null when it was not added, and the person is told why. */
  const addGenre = useCallback(async (name, english) => {
    try {
      const { genre } = await api('POST', 'genres', { name, name_en: english });
      setData((now) => ({ ...now, genres: [...now.genres, genre].sort((a, b) => a.name.localeCompare(b.name, 'ru')) }));
      return genre;
    } catch (error) {
      setToast(error.message);
      return null;
    }
  }, []);
  const reloadTeam = useCallback(() => reload(['team']), [reload]);
  const reloadReaders = useCallback(() => reload(['readers']), [reload]);
  const reloadTickets = useCallback(() => reload(['tickets']), [reload]);
  const reloadTemplates = useCallback(() => reload(['templates']), [reload]);
  const reloadService = useCallback(() => api('GET', 'service').then((answer) => setService(serviceOf(answer)), (error) => { setService((known) => (known && !known.problem ? known : { problem: error.message })); setToast(error.message); }), []);
  const awaited = data.duplicates === null;
  useEffect(() => { if (awaited) reload(['duplicates']); }, [awaited, reload]);
  /** Opened, so read; a failure only leaves the dot for the next time. */
  const readTicket = useCallback((number) => {
    setData((current) => ({ ...current, rows: current.rows.map((row) => (row.number === number ? { ...row, unread: false } : row)) }));
    api('PUT', `tickets/${number}/read`).catch(() => undefined);
  }, []);
  // Readers write while the page is open: it asks again while somebody looks at it. A miss is not worth a message, the next one comes soon.
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') reload(['tickets'], true); };
    const timer = setInterval(look, REFRESH_MS);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [reload]);
  const { rows, members } = data;
  const tickets = useMemo(() => rows.map((row) => ticketOf(row, members)), [rows, members]);

  const value = useMemo(() => ({
    ...data, tickets, readTicket, team: members.filter((item) => !item.gone), me, rights, act, reload, reloadTeam, reloadTickets, reloadTemplates, reloadBooks, reloadReaders, reloadService, toast, say: setToast, justLoaded, service, keepBooks, addGenre, watchCounts,
    genreName: (key) => data.genres.find((item) => item.key === key)?.name || key,
    can: mayOf({ me, rights }),
    reader: (id) => data.readers.find((item) => item.id === id),
    book: (id) => data.books.find((item) => item.id === id),
    // Someone who left keeps the name in the log and in old answers.
    member: (id) => members.find((item) => item.id === id),
  }), [data, tickets, readTicket, members, me, rights, act, reload, reloadTeam, reloadTickets, reloadTemplates, reloadBooks, reloadReaders, reloadService, toast, justLoaded, service, keepBooks, addGenre, watchCounts]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

/** Saves one change at a time; `busy` names the one under way until `reload` (told that name) has brought the list anew. */
export function useSaving(reload) {
  const { act } = useAdmin();
  const [busy, setBusy] = useState(null);
  const run = async (name, method, path, options) => {
    setBusy(name);
    const worked = await act(method, path, options);
    if (worked) await reload(name);
    setBusy(null);
    return worked;
  };
  return [busy, run];
}

/** The whole card of a book, asked for when only a row of it is known: undefined while it comes, null when there is none. */
export function useBook(id) {
  const { book, keepBooks, say } = useAdmin();
  const [missing, setMissing] = useState(null);
  const known = id ? book(id) : null;
  const wanted = Boolean(id) && !known?.full && missing !== id;
  useEffect(() => {
    if (!wanted) return;
    api('GET', `books/${id}`).then(({ book: row }) => keepBooks([row]), (error) => { setMissing(id); say(error.message); });
  }, [id, wanted, keepBooks, say]);
  if (!id || missing === id) return null;
  return known?.full ? known : undefined;
}
/** Found by the API, asked for once the typing pauses; null until the first answer. */
function useFound(path, key, text, limit) {
  const { say } = useAdmin();
  const [found, setFound] = useState(null);
  const asked = text.trim();
  useEffect(() => {
    if (!asked) { setFound(null); return undefined; }
    let late = false;
    const timer = setTimeout(() => {
      api('GET', `${path}?${new URLSearchParams({ q: asked.slice(0, 200), limit })}`).then((answer) => { if (!late) setFound(answer[key]); }, (error) => { if (!late) { setFound([]); say(error.message); } });
    }, 250);
    return () => { late = true; clearTimeout(timer); };
  }, [path, key, asked, limit, say]);
  return found;
}
export const useBookSearch = (text, limit) => useFound('books', 'items', text, limit);
export const useClubSearch = (text, limit) => useFound('clubs', 'clubs', text, limit);
