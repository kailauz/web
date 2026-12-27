import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/admin/api';
import { jpegOf } from '../../lib/admin/image';
import { KIND, STATUS, STATUSES } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { Top, waitingTickets } from './Shell';
import { Avatar, Badge, Button, Chips, Drawer, Empty, Field, Icon, Input, Pairs, Plus, Select, cx } from './ui';

const StatusBadge = ({ id }) => <Badge tone={STATUS[id][1]}>{STATUS[id][0]}</Badge>;

/** The picture opens in its own tab once its link has come. */
function Picture({ url }) {
  const label = <><Icon name="clip" size={16} />1 скриншот</>;
  return url ? <a href={url} target="_blank" rel="noreferrer" className={cx('line s accent')} style={{ marginTop: 6 }}>{label}</a> : <p className={cx('line s t3')} style={{ marginTop: 6 }}>{label}</p>;
}

function Message({ message, author, member, url }) {
  const own = message.from !== 'reader';
  const name = own ? member(message.from)?.name ?? message.name : author;
  return (
    <div className={cx('bubble', message.note ? 'note' : own && 'own')}>
      <p className={cx('c', !message.note && 'accent')} style={{ marginBottom: 4, color: message.note ? '#684A28' : undefined }}>{message.note ? `Заметка · ${name} · видит только команда` : name}</p>
      {message.report?.map(([label, text]) => <div key={label} style={{ marginBottom: 8 }}><p className={cx('s t3')}>{label}</p><p style={{ whiteSpace: 'pre-line' }}>{text}</p></div>)}
      {message.text && <p className={message.report ? cx('s t3') : undefined} style={{ whiteSpace: 'pre-line' }}>{message.text}</p>}
      {message.image && <Picture url={url} />}
      {message.at && <p className={cx('s t3')} style={{ marginTop: 6 }}>{message.at}</p>}
    </div>
  );
}

/** Ready answers: the list opens above the button, the last row adds a new one. */
function Templates({ onPick }) {
  const { templates } = useAdmin();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  return (
    <div className={cx('anchor')} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}>
      <Button look="white mid" aria-expanded={open} onClick={() => setOpen(!open)}>Шаблоны</Button>
      {open && (
        <div className={cx('pop above')}>
          <p className={cx('c t3')} style={{ padding: '8px 12px' }}>Шаблоны ответов</p>
          {templates.map((item) => <button key={item.id} type="button" className={cx('popItem')} onClick={() => { onPick(item.text); setOpen(false); }}>{item.title}</button>)}
          <button type="button" className={cx('popItem accent b')} onClick={() => { setOpen(false); setAdding(true); }}>＋ Новый шаблон</button>
        </div>
      )}
      {adding && <NewTemplate onClose={() => setAdding(false)} />}
    </div>
  );
}

function NewTemplate({ onClose }) {
  const { reloadTemplates } = useAdmin();
  const [busy, run] = useSaving(reloadTemplates);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const save = async () => { if (await run('add', 'POST', 'templates', { body: { title: title.trim(), text: text.trim() }, done: 'Сохранили' })) onClose(); };
  return (
    <Drawer title="Новый шаблон" pair onClose={onClose} footer={<><Button look="white" onClick={onClose}>Отмена</Button><Button busy={busy !== null} disabled={!title.trim() || !text.trim()} onClick={save}>Сохранить</Button></>}>
      <Field label="Название"><Input value={title} onChange={setTitle} /></Field>
      <Field label="Текст"><Input value={text} onChange={setText} rows={6} /></Field>
    </Drawer>
  );
}

function Composer({ ticket }) {
  const { reloadTickets, say } = useAdmin();
  const [busy, run] = useSaving(reloadTickets);
  const [mode, setMode] = useState('reply');
  const [drafts, setDrafts] = useState({ reply: '', note: '' });
  // Only a status chosen here goes with the answer: a colleague may have set another one meanwhile.
  const [status, setStatus] = useState(null);
  const [file, setFile] = useState(null);
  const picker = useRef(null);
  // One key per answer, kept until it is saved: pressing again after a lost connection does not send it twice.
  const keys = useRef({});
  const note = mode === 'note';
  const text = drafts[mode];
  // A status chosen without words is saved by the same button.
  const statusOnly = !note && !text.trim() && !file && Boolean(status) && status !== ticket.status;
  const write = (value) => setDrafts((current) => ({ ...current, [mode]: value }));
  const send = async () => {
    if (busy) return;
    if (statusOnly) {
      if (await run('send', 'PATCH', `tickets/${ticket.id}`, { body: { status } })) setStatus(null);
      return;
    }
    if (!text.trim()) return;
    keys.current[mode] ||= crypto.randomUUID();
    let image;
    try {
      image = file ? await jpegOf(file) : undefined;
    } catch (error) {
      say(error.message);
      return;
    }
    const body = { key: keys.current[mode], text: text.trim(), image, ...(note || !status ? {} : { status }) };
    if (!await run('send', 'POST', `tickets/${ticket.id}/${note ? 'notes' : 'replies'}`, { body })) return;
    delete keys.current[mode];
    write('');
    setFile(null);
    if (!note) setStatus(null);
  };
  return (
    <div className={cx('composer', note && 'note')}>
      <div className={cx('line')} style={{ gap: 12 }}>
        <div className={cx('segments')}>
          <button type="button" aria-pressed={!note} onClick={() => setMode('reply')}>Ответ читателю</button>
          <button type="button" aria-pressed={note} onClick={() => setMode('note')}>Заметка команде</button>
        </div>
        <span className={cx('grow')} />
        <Templates onPick={write} />
      </div>
      <textarea value={text} maxLength={2000} aria-label={note ? 'Заметка команде' : 'Ответ читателю'} placeholder={note ? 'Заметка' : 'Ответ'} onChange={(event) => write(event.target.value)} onKeyDown={(event) => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') send(); }} />
      <div className={cx('line')} style={{ gap: 12 }}>
        <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => { setFile(event.target.files[0] || null); event.target.value = ''; }} />
        <button type="button" className={cx('t3')} aria-label="Приложить снимок" onClick={() => picker.current.click()}><Icon name="clip" /></button>
        <span className={cx('s t3 grow')}>{file ? file.name : note ? 'Читатель этого не увидит' : ticket.kind === 'mail' ? 'Уйдёт письмом' : 'Придёт в приложение и уведомлением'}</span>
        {!note && <Select look="mid" label="Статус после ответа" value={status || ticket.status} onChange={setStatus} options={STATUSES[ticket.kind].map((id) => [id, `Статус: ${STATUS[id][0]}`])} />}
        <Button look="mid" busy={busy !== null} disabled={!text.trim() && !statusOnly} onClick={send}>{note || statusOnly ? 'Сохранить' : 'Отправить'}</Button>
      </div>
    </div>
  );
}

function Thread({ ticket }) {
  const { member, reader, team, reloadTickets, say } = useAdmin();
  const [busy, run] = useSaving(reloadTickets);
  const [links, setLinks] = useState(null);
  const end = useRef(null);
  const author = reader(ticket.reader)?.name ?? ticket.email;
  useEffect(() => { end.current.scrollTop = end.current.scrollHeight; }, [ticket.id, ticket.messages.length]);
  const pictures = ticket.messages.filter((message) => message.image).length;
  useEffect(() => {
    if (!pictures) return undefined;
    let late = false;
    api('GET', `tickets/${ticket.id}/images`).then(({ screenshot, entries }) => { if (!late) setLinks({ screenshot, ...entries }); }, (error) => { if (!late) say(error.message); });
    return () => { late = true; };
  }, [ticket.id, pictures, say]);
  const set = (body) => run(Object.keys(body)[0], 'PATCH', `tickets/${ticket.id}`, { body });
  return (
    <section className={cx('pane')} style={{ overflow: 'hidden' }}>
      <div className={cx('line')} style={{ gap: 12, padding: '16px 24px', borderBottom: '1px solid #E5DDD4', flex: 'none' }}>
        <div className={cx('grow')}><h2 className={cx('b nw')} style={{ fontWeight: 600 }}>{ticket.title}</h2><p className={cx('s t3')} style={{ marginTop: 3 }}>№{ticket.id} · {KIND[ticket.fromTeam ? 'team' : ticket.kind]} · {ticket.opened}</p></div>
        {busy === 'status' ? <Button look="white mid" busy>{STATUS[ticket.status][0]}</Button>
          : <Select look="mid" label="Статус" value={ticket.status} onChange={(status) => set({ status })} options={STATUSES[ticket.kind].map((id) => [id, STATUS[id][0]])} />}
        {busy === 'assignee' ? <Button look="white mid" busy>{ticket.assignee ? `Отвечает ${member(ticket.assignee)?.name}` : 'Никто не взял'}</Button>
          : <Select look="mid" label="Кто отвечает" value={ticket.assignee || ''} onChange={(assignee) => set({ assignee: assignee || null })} options={[['', 'Никто не взял'], ...team.map((item) => [item.id, `Отвечает ${item.name}`])]} />}
      </div>
      <div ref={end} className={cx('thread')}>{ticket.messages.map((message, index) => <Message key={index} message={message} author={author} member={member} url={links?.[message.image]} />)}</div>
      <Composer key={ticket.id} ticket={ticket} />
    </section>
  );
}

function About({ ticket }) {
  const { tickets, reader, reloadTickets } = useAdmin();
  const [busy, run] = useSaving(reloadTickets);
  const person = reader(ticket.reader);
  const others = tickets.filter((item) => item.id !== ticket.id && item.reader && item.reader === ticket.reader);
  const similar = tickets.find((item) => item.id === ticket.similar && !item.mergedInto);
  const merge = () => run('merge', 'POST', `tickets/${ticket.id}/merge`, { body: { other: similar.id }, done: 'Объединили' });
  return (
    <aside className={cx('pane paper pad')}>
      {person ? (
        <>
          <div className={cx('line')} style={{ gap: 12 }}><Avatar name={person.name} size="large" /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{person.name}</p>{person.handle && <p className={cx('s t3')} style={{ margin: '2px 0 6px' }}>{person.handle}</p>}{person.plus && <Plus />}</div></div>
          <Pairs items={[['Приложение', person.app], person.phone !== '–' && ['Телефон', person.phone], ['С нами', `с ${person.joined}`], ['Книг', person.books], ['Последний раз', person.seen.toLowerCase()]].filter(Boolean)} />
          <Link href={`/admin/readers/${person.id}`} shallow className={cx('btn white mid full')}>Открыть профиль</Link>
        </>
      ) : <div className={cx('line')} style={{ gap: 12 }}><Avatar name={ticket.email} size="large" /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{ticket.email}</p><p className={cx('s t3')} style={{ marginTop: 2 }}>Без аккаунта</p></div></div>}
      {others.length > 0 && <div className={cx('block')}><p className={cx('c t3')} style={{ marginBottom: 8 }}>Другие обращения</p>{others.map((item) => <Link key={item.id} href={`/admin/inbox/${item.id}`} shallow style={{ display: 'block', marginBottom: 8 }}><p className={cx('nw')}>№{item.id} {item.title}</p><p className={cx('s t3')} style={{ marginTop: 2 }}>{STATUS[item.status][0]} · {item.opened}</p></Link>)}</div>}
      {similar && <div className={cx('block')}><p className={cx('c t3')} style={{ marginBottom: 8 }}>Похожее у других</p><Link href={`/admin/inbox/${similar.id}`} shallow><p className={cx('nw')}>№{similar.id} {similar.title}</p><p className={cx('s t3')} style={{ margin: '2px 0 12px' }}>{reader(similar.reader)?.name} · {STATUS[similar.status][0].toLowerCase()}</p></Link><Button look="white mid full" busy={busy !== null} onClick={merge}>Объединить обращения</Button></div>}
    </aside>
  );
}

export default function Inbox({ path: [, id], open }) {
  const { tickets, me, member, reader, readTicket } = useAdmin();
  // Without a number in the address the first one opens, and stays open when the list moves on.
  const [held, setHeld] = useState(null);
  const [filter, setFilter] = useState('waiting');
  // A merged one is shown again when its reader writes.
  const live = tickets.filter((item) => !item.mergedInto || item.waiting);
  const lists = { waiting: waitingTickets(live), mine: live.filter((item) => item.assignee === me.id), all: live };
  const ticket = tickets.find((item) => String(item.id) === id) || (id ? null : tickets.find((item) => item.id === held) || lists[filter][0]);
  const list = lists[filter];
  useEffect(() => { setHeld(ticket?.id ?? null); }, [ticket?.id]);
  useEffect(() => { if (ticket?.unread) readTicket(ticket.id); }, [ticket?.id, ticket?.unread, readTicket]);
  return (
    <>
      <Top title="Обращения" />
      <div className={cx('body')} style={{ gridTemplateColumns: ticket ? 'var(--list) minmax(0, 1fr) var(--about)' : 'var(--list) minmax(0, 1fr)' }}>
        <section className={cx('pane paper')}>
          <Chips value={filter} onChange={(next) => { setFilter(next); setHeld(null); }} items={[['waiting', 'Ждут ответа', lists.waiting.length], ['mine', 'Мои', lists.mine.length], ['all', 'Все']]} />
          {list.map((item) => {
            const name = reader(item.reader)?.name ?? item.email;
            const last = item.messages.filter((message) => !message.note).at(-1);
            return (
              <button key={item.id} type="button" className={cx('row', item.id === ticket?.id && 'on')} onClick={() => open(`inbox/${item.id}`)}>
                <Avatar name={name} />
                <span style={{ minWidth: 0 }}>
                  <span className={cx('line')}><span className={cx('c nw grow')}>{name}</span><span className={cx('s t3')}>{item.at}</span></span>
                  <p className={cx('nw', item.waiting && 'b')} style={{ marginTop: 3 }}>{item.title}</p>
                  <p className={cx('s t3 nw')} style={{ marginTop: 3 }}>{last.report?.[0]?.[1] ?? last.text}</p>
                  <span className={cx('line')} style={{ marginTop: 8 }}>
                    {item.urgent && <Badge tone="bad">Срочно</Badge>}{item.kind === 'mail' ? <Badge>Письмо</Badge> : <StatusBadge id={item.status} />}
                    <span className={cx('grow')} />{item.assignee && <Avatar name={member(item.assignee)?.name || ''} size="small" />}{item.unread && <span className={cx('dot')} />}
                  </span>
                </span>
              </button>
            );
          })}
          {!list.length && <Empty />}
        </section>
        {ticket ? <><Thread key={ticket.id} ticket={ticket} /><About ticket={ticket} /></> : <div className={cx('pane')}><Empty /></div>}
      </div>
    </>
  );
}
