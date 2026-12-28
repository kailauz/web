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

/** Everything the pages need first, by what the person may do. The state of the service is not waited for: its pages ask for it themselves. */
export async function loadAdmin() {
  const { me, rights } = await api('GET', 'me');
  const may = (right) => rights[right].includes(me.role);
  const [{ members }, { tickets }, { templates }, { readers }, { counts, genres }, [checks, moderation]] = await Promise.all([
    api('GET', 'team'), api('GET', 'tickets'), api('GET', 'templates'), api('GET', 'readers'), api('GET', 'books/summary'), loadQueues(may),
  ]);
  return {
    me, rights, team: members, tickets, templates, counts, genres,
    lists: { readers: readers.map(readerOf), ...queues(checks, moderation), books: withBooks([], [...checks.books, ...moderation.books].map(bookOf)) },
  };
}
const EMPTY = { checks: { books: [], proposals: [], senders: [], duplicates: [] }, reports: { books: [], reports: [] } };
const loadQueues = (may) => Promise.all([may('books') ? api('GET', 'checks') : EMPTY.checks, may('reports') ? api('GET', 'reports') : EMPTY.reports]);
/** What waits in «Проверка книг» and «Жалобы»; `added` are the ids of the new books. */
const queues = (checks, moderation) => ({
  added: checks.books.filter((book) => book.status === 'unverified').map((book) => book.id), proposals: checks.proposals.map((row) => proposalOf(row, checks.senders)),
  duplicates: checks.duplicates.map(duplicateOf), reports: moderation.reports.map(reportOf),
});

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
  const [genres, setGenres] = useState(start.genres);
  /** null until it came, `{ problem }` when it did not. */
  const [service, setService] = useState(null);
  const loadedAt = useRef(Date.now());
  const justLoaded = useCallback(() => Date.now() - loadedAt.current < REFRESH_MS, []);
  const [counts, setCounts] = useState(start.counts);
  const [team, setTeam] = useState(start.team);
  const [rows, setRows] = useState(start.tickets);
  const [templates, setTemplates] = useState(start.templates);
  const [state, setState] = useState(start.lists);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  /** Put two books on the «possible duplicates» list, once per pair, and return the pair's id. */
  const pair = useCallback((a, b, why) => {
    const known = state.duplicates.find((item) => [item.a, item.b].includes(a.id) && [item.a, item.b].includes(b.id));
    if (known) return known.id;
    const [first, second] = a.readers >= b.readers ? [a, b] : [b, a];
    const id = `${first.id}_${second.id}`;
    setState((current) => ({ ...current, duplicates: [{ id, a: first.id, b: second.id, why }, ...current.duplicates] }));
    return id;
  }, [state.duplicates]);

  const keepBooks = useCallback((rows) => { const came = rows.map(bookOf); setState((current) => ({ ...current, books: withBooks(current.books, came) })); return came; }, []);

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
  /** After a change of these books: the queues, the numbers and one open card come anew; other cards are asked for when they are opened. */
  const reloadBooks = useCallback(async (ids = []) => {
    try {
      const [[checks, moderation], summary, one] = await Promise.all([
        loadQueues((right) => rights[right].includes(me.role)), api('GET', 'books/summary'), ids.length === 1 ? api('GET', `books/${ids[0]}`).catch(() => null) : null,
      ]);
      setCounts(summary.counts);
      setGenres(summary.genres);
      const came = [...checks.books, ...moderation.books, ...(one ? [one.book] : [])].map(bookOf);
      setState((current) => ({ ...current, ...queues(checks, moderation), books: withBooks(current.books.map((book) => ({ ...book, full: false })), came) }));
    } catch (error) {
      setToast(error.message);
    }
  }, [me.role, rights]);
  /** A genre the directory has not; null when it was not added, and the person is told why. */
  const addGenre = useCallback(async (name, english) => {
    try {
      const { genre } = await api('POST', 'genres', { name, name_en: english });
      setGenres((now) => [...now, genre].sort((a, b) => a.name.localeCompare(b.name, 'ru')));
      return genre;
    } catch (error) {
      setToast(error.message);
      return null;
    }
  }, []);
  const reloadTeam = useCallback(() => api('GET', 'team').then(({ members }) => setTeam(members), (error) => setToast(error.message)), []);

  const reloadService = useCallback(() => api('GET', 'service').then((answer) => setService(serviceOf(answer)), (error) => { setService((known) => (known && !known.problem ? known : { problem: error.message })); setToast(error.message); }), []);
  const reloadReaders = useCallback(() => api('GET', 'readers').then(({ readers }) => setState((current) => ({ ...current, readers: readers.map(readerOf) })), (error) => setToast(error.message)), []);
  const reloadTickets = useCallback(() => api('GET', 'tickets').then(({ tickets }) => setRows(tickets), (error) => setToast(error.message)), []);
  const reloadTemplates = useCallback(() => api('GET', 'templates').then((answer) => setTemplates(answer.templates), (error) => setToast(error.message)), []);
  /** Opened, so read; a failure only leaves the dot for the next time. */
  const readTicket = useCallback((number) => {
    setRows((current) => current.map((row) => (row.number === number ? { ...row, unread: false } : row)));
    api('PUT', `tickets/${number}/read`).catch(() => undefined);
  }, []);
  // Readers write while the page is open: it asks again while somebody looks at it. A miss is not worth a message, the next one comes soon.
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') api('GET', 'tickets').then(({ tickets }) => setRows(tickets), () => undefined); };
    const timer = setInterval(look, REFRESH_MS);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, []);
  const tickets = useMemo(() => rows.map((row) => ticketOf(row, team)), [rows, team]);

  const value = useMemo(() => ({
    ...state, tickets, templates, reloadTickets, reloadTemplates, readTicket, team: team.filter((item) => !item.gone), me, rights, act, reloadTeam, reloadBooks, reloadReaders, reloadService, pair, toast, say: setToast, justLoaded, service, counts, keepBooks, genres, addGenre,
    genreName: (key) => genres.find((item) => item.key === key)?.name || key,
    can: (right) => rights[right].includes(me.role),
    reader: (id) => state.readers.find((item) => item.id === id),
    book: (id) => state.books.find((item) => item.id === id),
    // Someone who left keeps the name in the log and in old answers.
    member: (id) => team.find((item) => item.id === id),
  }), [state, tickets, templates, reloadTickets, reloadTemplates, readTicket, team, me, rights, justLoaded, service, counts, genres, addGenre, keepBooks, act, reloadTeam, reloadBooks, reloadReaders, reloadService, pair, toast]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

/** Saves one change at a time; `busy` names the one under way until `reload` has brought the list anew. */
export function useSaving(reload) {
  const { act } = useAdmin();
  const [busy, setBusy] = useState(null);
  const run = async (name, method, path, options) => {
    setBusy(name);
    const worked = await act(method, path, options);
    if (worked) await reload();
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
