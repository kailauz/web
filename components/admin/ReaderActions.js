import { useMemo, useState } from 'react';
import { plural } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { Avatar, Button, Chips, Drawer, Field, Input, Plus, Select, SwitchRow, cx } from './ui';

const names = (people) => people.map((item) => item.name).join(', ');
const useChosen = (ids) => useAdmin().readers.filter((item) => ids.includes(item.id));
const People = ({ people }) => (
  <div>{people.map((item) => <div key={item.id} className={cx('mini')}><Avatar name={item.name} /><span className={cx('b nw grow')}>{item.name}</span>{item.plus && <Plus />}</div>)}</div>
);

/** What was sent shows among the requests too. */
function useSending() {
  const { reloadReaders, reloadTickets } = useAdmin();
  return useSaving(() => Promise.all([reloadReaders(), reloadTickets()]));
}
/** The same words pressed again after a lost answer are sent once; other words are a new message. */
const useKey = (...parts) => useMemo(() => crypto.randomUUID(), parts);

const TERMS = [['week', 'Неделя'], ['month', 'Месяц'], ['quarter', '3 месяца'], ['year', 'Год'], ['forever', 'Навсегда']];
const TERM_WORDS = { week: 'неделю', month: 'месяц', quarter: '3 месяца', year: 'год' };
const thanks = (term) => `Спасибо, что помогаете делать Kailauz лучше! Дарим вам ${term === 'forever' ? 'Plus навсегда' : `${TERM_WORDS[term]} Plus`}.`;

/** Plus as a gift: a gifted one gets longer; people who pay or have it for good are left out. */
const needsNone = ({ plus }) => Boolean(plus) && (plus.source === 'store' || !plus.until);
export function GiftDrawer({ ids, onClose, onDone }) {
  const [busy, run] = useSending();
  const people = useChosen(ids);
  const have = people.filter(needsNone);
  const lucky = people.filter((item) => !needsNone(item));
  const [term, setTerm] = useState('month');
  const [tell, setTell] = useState(true);
  const [text, setText] = useState(null);
  const [reason, setReason] = useState('');
  const message = tell ? (text ?? thanks(term)).trim() : null;
  const key = useKey(term, reason, message);
  const give = async () => {
    if (await run('gift', 'POST', 'readers/gift', { body: { ids: lucky.map((item) => item.id), key, term, reason: reason.trim(), message }, done: 'Подарили' })) onDone();
  };
  return (
    <Drawer title="Подарить Plus" pair onClose={onClose} footer={<><Button look="white" onClick={onClose}>Отмена</Button><Button busy={busy !== null} disabled={!lucky.length || !reason.trim() || message === ''} onClick={give}>Подарить</Button></>}>
      <People people={people} />
      {have.length > 0 && <p className={cx('notice')}>Plus уже есть, подарок не нужен: {names(have)}.{lucky.length > 0 && ` Подарим остальным: ${lucky.length}.`}</p>}
      <div className={cx('field')}><span>На сколько</span><Chips bare value={term} onChange={setTerm} items={TERMS} /></div>
      <Field label="Причина"><Input value={reason} onChange={setReason} maxLength={200} /></Field>
      <SwitchRow label="Сообщить в приложении" on={tell} onChange={setTell} />
      {tell && <Field label="Сообщение"><Input value={text ?? thanks(term)} onChange={setText} rows={3} maxLength={500} /></Field>}
      <p className={cx('s t3')}>{term === 'forever' ? 'Денег не спишет' : 'Закончится сам, денег не спишет'}</p>
    </Drawer>
  );
}

const REASONS = [['asked', 'Попросили сами'], ['spam', 'Спам'], ['rules', 'Нарушение правил'], ['trial', 'Пробный аккаунт']];
export function DeleteReaders({ ids, onClose, onDone }) {
  const [busy, run] = useSaving(useAdmin().reloadReaders);
  const people = useChosen(ids);
  const paying = people.filter((item) => item.plus?.source === 'store' && item.plus.renews);
  const many = people.length > 1;
  const [reason, setReason] = useState('asked');
  const [tell, setTell] = useState(true);
  const [typed, setTyped] = useState('');
  const erase = async () => {
    if (await run('delete', 'POST', 'readers/delete', { body: { ids, reason, tell }, done: 'Закрыли доступ' })) onDone();
  };
  return (
    <Drawer title={many ? `Удалить ${plural(people.length, 'аккаунт', 'аккаунта', 'аккаунтов')}?` : 'Удалить аккаунт?'} pair onClose={onClose}
      footer={<><Button look="white" onClick={onClose}>Отмена</Button><Button look="red" busy={busy !== null} disabled={many && typed.trim() !== String(people.length)} onClick={erase}>{many ? `Удалить ${people.length}` : 'Удалить'}</Button></>}>
      <People people={people} />
      <p>Доступ закроется сразу. 30 дней {many ? 'аккаунты' : 'аккаунт'} можно восстановить, потом книги, отзывы и история удалятся навсегда.</p>
      {paying.length > 0 && <p className={cx('notice')}>Платная подписка: {names(paying)}. Магазин будет списывать деньги, пока её не отменят в магазине.{tell && ' Напишем об этом.'}</p>}
      <Field label="Причина"><Select look="full" value={reason} onChange={setReason} options={REASONS} /></Field>
      <SwitchRow label="Сообщить письмом" on={tell} onChange={setTell} />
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

/** Closing or opening reviews and comments; the same action for one person and for many. The first of the pair: it is being saved. */
export function useRestrict() {
  const [busy, run] = useSaving(useAdmin().reloadReaders);
  return [busy !== null, (people, closed) => run('publishing', 'POST', 'readers/publishing', { body: { ids: people.map((item) => item.id), closed }, done: closed ? 'Запретили' : 'Разрешили' })];
}
