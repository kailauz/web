import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import { ROLE, SECTION, plural } from '../../lib/admin/labels';
import { useAdmin, useBookSearch, useClubSearch } from '../../lib/admin/store';
import { Avatar, Cover, Icon, cx } from './ui';

/** Who has waited longest comes first. */
export const waitingTickets = (tickets) => tickets.filter((ticket) => ticket.waiting).sort((a, b) => new Date(a.since) - new Date(b.since));
/** null while the possible duplicates are on their way. */
export const checkCount = ({ added, proposals, duplicates, pairs, failed }) => (duplicates || failed.includes('duplicates') ? added.length + proposals.length + pairs : null);

/** One search for everything: a reader, a book, a club or a request by its number. */
function Search() {
  const { readers, tickets, can } = useAdmin();
  const router = useRouter();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const field = useRef(null);
  useEffect(() => {
    const onKey = (event) => { if ((event.metaKey || event.ctrlKey) && event.code === 'KeyK') { event.preventDefault(); field.current.focus(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const books = useBookSearch(open ? text : '', 4);
  const clubs = useClubSearch(open && can('reports') ? text : '', 4);
  const plain = (value) => String(value || '').toLowerCase().replace(/ё/g, 'е');
  const asked = plain(text.trim().replace(/^№/, ''));
  const has = (...values) => values.some((value) => plain(value).includes(asked));
  const found = !asked ? [] : [
    ...tickets.filter((item) => has(item.id, item.title)).slice(0, 4).map((item) => ({ key: `t${item.id}`, href: `/admin/inbox/${item.id}`, icon: <Icon name="chat" />, title: `№${item.id} ${item.title}` })),
    ...readers.filter((item) => has(item.name, item.handle, can('emails') && item.email)).slice(0, 4).map((item) => ({ key: `r${item.id}`, href: `/admin/readers/${item.id}`, icon: <Avatar name={item.name} size="small" />, title: item.name, note: item.handle })),
    ...(books || []).map((item) => ({ key: `b${item.id}`, href: `/admin/books/${item.id}`, icon: <Cover src={item.cover} width={24} />, title: item.title, note: item.author })),
    ...(clubs || []).map((item) => ({ key: `c${item.id}`, href: `/admin/reports/club/${item.id}`, icon: <Cover src={item.cover} width={24} />, title: item.name, note: plural(item.people, 'участник', 'участника', 'участников') })),
  ];
  const leave = () => { setOpen(false); setText(''); };
  const onKeyDown = (event) => {
    if (event.key === 'Escape') { leave(); field.current.blur(); }
    if (event.key === 'Enter' && found[0]) { router.push(found[0].href, undefined, { shallow: true }); leave(); field.current.blur(); }
  };
  return (
    <div className={cx('search')} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <label className={cx('searchBox')}>
        <Icon name="search" size={18} />
        <input ref={field} value={text} placeholder="Читатель, книга, №" aria-label="Поиск" onFocus={() => setOpen(true)} onChange={(event) => { setText(event.target.value); setOpen(true); }} onKeyDown={onKeyDown} />
        {text ? <button type="button" aria-label="Очистить" onClick={() => setText('')}><Icon name="close" size={18} /></button> : <span className={cx('key')}>⌘K</span>}
      </label>
      {open && asked && (
        <div className={cx('pop below')}>
          {found.map((item) => <Link key={item.key} href={item.href} shallow className={cx('popItem')} onClick={leave}>{item.icon}<span className={cx('nw')}>{item.title}{item.note && <span className={cx('t3')}> · {item.note}</span>}</span></Link>)}
          {!found.length && books && (clubs || !can('reports')) && <p className={cx('t3')} style={{ padding: '10px 12px' }}>Ничего не нашли</p>}
        </div>
      )}
    </div>
  );
}

export function Shell({ section, onSignOut, children }) {
  const admin = useAdmin();
  const { me, toast, can } = admin;
  const [menu, setMenu] = useState(false);
  const nav = [
    ['', 'home'], ['inbox', 'chat', waitingTickets(admin.tickets).length], can('books') && ['check', 'check', checkCount(admin)], can('reports') && ['reports', 'flag', admin.reports.filter((item) => !item.decision).length], null,
    ['readers', 'user'], ['books', 'book'], null,
    ['service', 'gauge'], ['log', 'list'], can('team') && ['team', 'team'],
  ].filter((item) => item !== false);
  return (
    <div className={cx('app')}>
      <nav className={cx('side')} aria-label="Разделы">
        <div className={cx('logo h')}>Kailauz</div>
        {nav.map((item, index) => (item
          ? <Link key={item[0]} href={`/admin/${item[0]}`} shallow className={cx('nav', item[0] === section && 'on')} aria-current={item[0] === section ? 'page' : undefined}><Icon name={item[1]} /><span>{SECTION[item[0]]}</span>{item[2] > 0 && <b>{item[2]}</b>}</Link>
          : <div key={`line-${index}`} className={cx('sep')} />))}
        <div className={cx('anchor')} style={{ marginTop: 'auto' }}>
          {menu && <div className={cx('pop')} style={{ left: 0, right: 0, bottom: 'calc(100% + 8px)' }}><button type="button" className={cx('popItem')} onClick={onSignOut}>Выйти</button></div>}
          <button type="button" className={cx('me')} aria-expanded={menu} onClick={() => setMenu(!menu)}><Avatar name={me.name} /><span><p className={cx('c')}>{me.name}</p><p className={cx('s t3')}>{ROLE[me.role]}</p></span></button>
        </div>
      </nav>
      <div className={cx('main')}>{children}</div>
      {toast && <div className={cx('toast')} role="status">{toast}</div>}
    </div>
  );
}

export const Top = ({ title, back, children }) => (
  <header className={cx('top')}>
    <h1 className={cx('h')}>{back && <Link href={back} shallow aria-label="Назад"><Icon name="left" size={22} /></Link>}{title}</h1>
    {children}
    <Search />
  </header>
);
