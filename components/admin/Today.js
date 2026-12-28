import Link from 'next/link';
import { useEffect } from 'react';
import { useAdmin } from '../../lib/admin/store';
import { clock, day, number, plural, word } from '../../lib/admin/labels';
import { reportTitle } from '../../lib/admin/shape';
import { ReportIcon } from './Reports';
import { Top, checkCount, waitingTickets } from './Shell';
import { Avatar, Badge, Cover, Empty, Meter, Pairs, cx, waitingFor } from './ui';

const Tile = ({ href, count, title, text }) => (
  <Link href={href} shallow className={cx('card roomy')}>
    <p className={cx('xl')}>{count}</p><p className={cx('b')} style={{ marginTop: 4 }}>{title}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{text}</p>
  </Link>
);
const Todo = ({ href, icon, title, text, badge, action }) => (
  <div className={cx('todo')}>
    {icon}
    <div style={{ minWidth: 0 }}><p className={cx('b nw')}>{title}</p><p className={cx('s t3 nw')} style={{ marginTop: 3 }}>{text}</p></div>
    <div className={cx('line')} style={{ gap: 12 }}>{badge}<Link href={href} shallow className={cx('btn white mid')}>{action}</Link></div>
  </div>
);

const TODAY_LIMITS = ['mails', 'google', 'base', 'ai'];

export default function Today() {
  const admin = useAdmin();
  const { tickets, reports, duplicates, proposals, service, readers, reader, book, can, justLoaded, reloadService, reloadReaders, reloadBooks } = admin;
  // The page the day starts from shows what is there now, not what was there when the admin was opened.
  useEffect(() => { reloadService(); if (!justLoaded()) { reloadReaders(); reloadBooks(); } }, [justLoaded, reloadService, reloadReaders, reloadBooks]);
  const waiting = waitingTickets(tickets);
  const added = admin.added.map(book);
  const open = reports.filter((item) => !item.decision);
  const wait = waitingFor(service);
  const stopped = !wait && service.sources.find((item) => item[5] === 'bad');
  const last = !wait && service.lastImport && (day(service.lastImport, true) === 'Сегодня' ? `в ${clock(service.lastImport)}` : day(service.lastImport, true).toLowerCase());
  const ticketRow = (item) => (
    <Todo key={item.id} href={`/admin/inbox/${item.id}`} icon={<Avatar name={reader(item.reader)?.name ?? item.email} />} title={item.title}
      text={`Обращение №${item.id} · ${reader(item.reader)?.name ?? item.email} · ${item.waiting}`}
      badge={item.urgent ? <Badge tone="bad">Срочно</Badge> : item.kind === 'idea' ? <Badge tone="info">Идея</Badge> : <Badge>{item.kind === 'mail' ? 'Письмо' : 'Ошибка'}</Badge>} action="Ответить" />
  );
  const rows = [
    ...waiting.slice(0, 2).map(ticketRow),
    ...(can('reports') ? open.slice(0, 1).map((item) => <Todo key={item.id} href="/admin/reports" icon={<ReportIcon report={item} width={32} />} title={reportTitle(item, book(item.book))} text={`Жалоба: ${item.reason.toLowerCase()}`} badge={<Badge tone="warn">Жалоба</Badge>} action="Посмотреть" />) : []),
    ...(can('books') ? added.slice(0, 1).map((item) => <Todo key={item.id} href={`/admin/check/new/${item.id}`} icon={<Cover src={item.cover} width={32} />} title={item.title} text={`Новая книга от читателя${item.similar && book(item.similar) ? ' · есть похожая в каталоге' : ''}`} badge={<Badge tone="lilac">Книга</Badge>} action="Проверить" />) : []),
    ...waiting.slice(2, 3).map(ticketRow),
    ...(can('merge') ? duplicates.slice(0, 1).map((item) => <Todo key={item.id} href={`/admin/check/duplicates/${item.id}`} icon={<Cover src={book(item.a).cover} width={32} />} title={book(item.a).title} text="Две карточки одной книги" badge={<Badge tone="lilac">Дубль</Badge>} action="Сравнить" />) : []),
  ];
  return (
    <>
      <Top title="Сегодня" />
      <div className={cx('scroll')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
          <Tile href="/admin/inbox" count={waiting.length} title="Обращения ждут ответа" text={waiting.length ? `Самое старое ${waiting[0].waiting}` : 'Всем ответили'} />
          <Tile href="/admin/check" count={checkCount(admin)} title="Книги на проверке" text={`${plural(added.length, 'новая', 'новые', 'новых')}, ${proposals.length + duplicates.length} правок и дублей`} />
          <Tile href="/admin/reports" count={open.length} title={word(open.length, 'Жалоба ждёт решения', 'Жалобы ждут решения', 'Жалоб ждут решения')} text={open.length ? open[0].at[0].toUpperCase() + open[0].at.slice(1) : 'Все разобраны'} />
          <Tile href="/admin/service" count={wait ? '–' : service.failed} title="Импорт с ошибкой" text={wait ? '–' : last ? `Последний прошёл ${last}` : 'Импортов ещё не было'} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 380px', gap: 16, alignItems: 'start', marginTop: 16 }}>
          <section className={cx('card flush')}>
            <h2 className={cx('h')} style={{ padding: '16px 20px' }}>Начните с этого</h2>
            {rows.length ? rows : <Empty />}
          </section>
          <div style={{ display: 'grid', gap: 16 }}>
            <section className={cx('card')}>
              <div className={cx('line')} style={{ justifyContent: 'space-between', marginBottom: 6 }}><h2 className={cx('h')}>Сервис</h2>{!wait && (stopped ? <Badge tone="bad">{stopped[0]}: {stopped[4].toLowerCase()}</Badge> : <Badge tone="good">Всё работает</Badge>)}</div>
              {wait || TODAY_LIMITS.map((id) => service.limits.find(([name]) => name === id)).filter(Boolean).map(([id, [name, ...rest]]) => <Meter key={id} item={[id === 'base' ? 'Место в базе' : name, ...rest]} />)}
            </section>
            <section className={cx('card')}>
              <h2 className={cx('h')} style={{ marginBottom: 6 }}>Читатели</h2>
              <Pairs items={[['Всего', readers.length], ['Новых за неделю', readers.filter((item) => item.joinedDays < 7).length], ['Читали сегодня', wait ? '–' : service.readToday], ['С Kailauz Plus', readers.filter((item) => item.plus).length], ['Книг добавлено сегодня', wait ? '–' : number(service.booksToday)]]} />
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
