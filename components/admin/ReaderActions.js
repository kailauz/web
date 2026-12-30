import { useMemo, useState } from 'react';
import { plural } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { Avatar, Button, Drawer, Field, Input, Select, Will, cx } from './ui';

const names = (people) => people.map((item) => item.name).join(', ');
const useChosen = (ids) => useAdmin().readers.filter((item) => ids.includes(item.id));
const People = ({ people }) => (
  <div>{people.map((item) => <div key={item.id} className={cx('mini')}><Avatar name={item.name} /><span className={cx('b nw grow')}>{item.name}</span></div>)}</div>
);

/** What was sent shows among the requests too. */
function useSending() {
  const { reloadReaders, reloadTickets } = useAdmin();
  return useSaving(() => Promise.all([reloadReaders(), reloadTickets()]));
}
/** The same words pressed again after a lost answer are sent once; other words are a new message. */
const useKey = (...parts) => useMemo(() => crypto.randomUUID(), parts);

const REASONS = [['asked', 'Попросили сами'], ['spam', 'Спам'], ['rules', 'Нарушение правил'], ['trial', 'Пробный аккаунт']];
export function DeleteReaders({ ids, onClose, onDone }) {
  const [busy, run] = useSaving(useAdmin().reloadReaders);
  const people = useChosen(ids);
  const many = people.length > 1;
  const [reason, setReason] = useState('asked');
  const [typed, setTyped] = useState('');
  const erase = async () => {
    if (await run('delete', 'POST', 'readers/delete', { body: { ids, reason }, done: 'Закрыли доступ' })) onDone();
  };
  return (
    <Drawer title={many ? `Удалить ${plural(people.length, 'аккаунт', 'аккаунта', 'аккаунтов')}?` : 'Удалить аккаунт?'} pair onClose={onClose}
      footer={<><Button look="white" onClick={onClose}>Отмена</Button><Button look="red" busy={busy !== null} disabled={many && typed.trim() !== String(people.length)} onClick={erase}>{many ? `Удалить ${people.length}` : 'Удалить'}</Button></>}>
      <People people={people} />
      <p>Доступ закроется сразу. 30 дней {many ? 'аккаунты' : 'аккаунт'} можно восстановить, потом книги, отзывы и история удалятся навсегда.</p>
      <Field label="Причина"><Select look="full" value={reason} onChange={setReason} options={REASONS} /></Field>
      {many && <Field label="Впишите число аккаунтов, чтобы подтвердить"><Input value={typed} onChange={setTyped} inputMode="numeric" /></Field>}
    </Drawer>
  );
}

export function WriteDrawer({ ids, onClose, onDone = onClose }) {
  const [busy, run] = useSending();
  const people = useChosen(ids);
  const [text, setText] = useState('');
  const key = useKey(text);
  const send = async () => {
    if (await run('write', 'POST', 'readers/message', { body: { ids, key, text: text.trim() }, done: 'Отправили' })) onDone();
  };
  return (
    <Drawer title="Написать" pair onClose={onClose} footer={<><Button look="white" onClick={onClose}>Отмена</Button><Button busy={busy !== null} disabled={!text.trim()} onClick={send}>Отправить</Button></>}>
      <People people={people} />
      <Field label="Сообщение"><Input value={text} onChange={setText} rows={6} maxLength={2000} /></Field>
      <p className={cx('s t3')}>Придёт в приложение и уведомлением</p>
    </Drawer>
  );
}

const CLOSED = [['Новые отзывы', 'И полки тоже: их будет видеть только автор'], ['Старые отзывы', 'Останутся видны. После правки отзыв увидит только автор'], ['Комментарии', 'Новые не отправятся'], ['Уведомление', 'Не придёт. Напишите сами, если нужно'], ['Вернуть', 'Кнопкой «Разрешить публикации»']];
/** Before reviews and comments are closed: what changes for the reader. */
export function RestrictDrawer({ ids, onClose, onDone = onClose }) {
  const [saving, restrict] = useRestrict();
  const people = useChosen(ids), many = people.length > 1;
  const close = async () => { if (await restrict(people, true)) onDone(); };
  return (
    <Drawer title="Запретить публикации?" pair onClose={onClose} footer={<><Button look="white" disabled={saving} onClick={onClose}>Отмена</Button><Button look="red" busy={saving} onClick={close}>Запретить</Button></>}>
      {many && <People people={people} />}
      <p>{many ? 'Они смогут' : `${people[0]?.name} сможет`} читать, отмечать книги и писать для себя.</p>
      <Will title="Что изменится" items={CLOSED} />
    </Drawer>
  );
}

/** Closing (after `RestrictDrawer`) or opening reviews and comments; the same action for one person and for many. The first of the pair: it is being saved. */
export function useRestrict() {
  const [busy, run] = useSaving(useAdmin().reloadReaders);
  return [busy !== null, (people, closed) => run('publishing', 'POST', 'readers/publishing', { body: { ids: people.map((item) => item.id), closed }, done: closed ? 'Запретили' : 'Разрешили' })];
}
