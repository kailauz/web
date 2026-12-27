import { useState } from 'react';
import { number } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { CoverField, LanguageSelect, bookError, changesOf } from './BookForm';
import { Button, Cover, Drawer, Field, Icon, Input, Switch, cx } from './ui';

export const editionDraft = ({ title, publisher, year, pages, language, isbn }) => ({ title, publisher: publisher || '', year: year ?? '', pages: pages ?? '', language: language || '', isbn: isbn || '' });
/** The cover on the screen: the one just chosen, else the one the edition has now. */
const pictured = (draft, edition) => ({ ...draft, cover: draft.picture || draft.link ? draft.cover : edition?.cover });

/** What an edition has of its own, with its cover on the left. */
export function EditionForm({ draft, set, edition, large, onFind, finding, children }) {
  const field = (name) => ({ value: draft[name], onChange: (value) => set({ ...draft, [name]: value }) });
  const shown = pictured(draft, edition);
  const word = shown.cover ? 'Заменить' : 'Добавить';
  return (
    <div className={cx(large && 'bookPane')} style={large ? undefined : { display: 'grid', gridTemplateColumns: '140px minmax(0, 1fr)', gap: 20 }}>
      <CoverField draft={shown} set={set} width={large ? 'var(--cover)' : 140} empty={large && 'Нет обложки'} labels={large ? [`${word} обложку`, 'Найти обложку'] : [word]} canFind={Boolean(draft.isbn.trim())} finding={finding} onFind={onFind}>{children}</CoverField>
      <div style={{ display: 'flex', flexDirection: 'column', gap: large ? 14 : 12, minWidth: 0 }}>
        <Field label="Название"><Input {...field('title')} /></Field>
        <Field label="Издательство"><Input {...field('publisher')} /></Field>
        <div className={cx(large && 'trio')} style={large ? undefined : { display: 'grid', gridTemplateColumns: '88px 88px minmax(0, 1fr)', gap: 12 }}>
          <Field label="Год"><Input {...field('year')} inputMode="numeric" /></Field>
          <Field label="Страниц"><Input {...field('pages')} inputMode="numeric" /></Field>
          <Field label="Язык"><LanguageSelect {...field('language')} /></Field>
        </div>
        <Field label="ISBN, по желанию"><Input {...field('isbn')} placeholder="Не указан" /></Field>
      </div>
    </div>
  );
}

/** The editions on the card of the book; each opens. */
export function EditionList({ editions, onOpen, onAdd }) {
  return (
    <div>
      <div className={cx('line')} style={{ justifyContent: 'space-between', marginBottom: 8 }}><p className={cx('c t3')}>Издания</p>{onAdd && <Button look="white mid" onClick={onAdd}>Добавить издание</Button>}</div>
      {editions.map((item) => (
        <button key={item.id} type="button" className={cx('edition')} onClick={() => onOpen(item.id)}>
          <Cover src={item.cover} width={40} />
          <span style={{ minWidth: 0 }}><p className={cx('b nw')}>{item.line}</p>{item.about && <p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{item.about}</p>}</span>
          <span className={cx('line s t3')}>{item.readers > 0 && `${number(item.readers)} чит.`}<Icon name="right" size={17} /></span>
        </button>
      ))}
    </div>
  );
}

/** One edition of the book, or a new one (without `edition`). */
export function EditionDrawer({ book, edition, onBack, onSaved }) {
  const { say, reloadBooks, can } = useAdmin();
  const [busy, run] = useSaving(async () => { await Promise.all([reloadBooks([book.id]), onSaved?.()]); });
  const [draft, setDraft] = useState(() => editionDraft(edition || { title: book.title, language: book.language || 'ru' }));
  const [main, setMain] = useState(Boolean(edition?.main));
  const save = async () => {
    const error = bookError(draft);
    if (error) { say(error); return; }
    const body = { ...changesOf(draft, edition && editionDraft(edition)), ...(main && !edition?.main ? { main } : {}) };
    if (await run('save', edition ? 'PATCH' : 'POST', edition ? `editions/${edition.id}` : `books/${book.id}/editions`, { body, done: edition ? 'Сохранили' : 'Добавили' })) onBack();
  };
  const hide = async () => { if (await run('hide', 'POST', `editions/${edition.id}/hide`, { done: 'Скрыли' })) onBack(); };
  return (
    <Drawer title={edition ? 'Издание' : 'Новое издание'} wide onClose={onBack} footer={(
      <>
        {can('books') && <Button busy={busy === 'save'} disabled={busy !== null} onClick={save}>Сохранить</Button>}
        <Button look="white" disabled={busy !== null} onClick={onBack}>Назад</Button>
        {can('books') && edition && <><span className={cx('grow')} /><Button look="white redText" busy={busy === 'hide'} disabled={busy !== null || edition.main} onClick={hide}>Скрыть издание</Button></>}
      </>
    )}>
      <p className={cx('t2')}>{[book.title, book.author].filter(Boolean).join(' · ')}</p>
      <EditionForm draft={draft} set={setDraft} edition={edition} />
      <div className={cx('line block')} style={{ justifyContent: 'space-between', gap: 16 }}>
        <div><p className={cx('b')}>Основное издание</p><p className={cx('s t3')} style={{ marginTop: 4 }}>Его обложку увидят те, кто не выбрал издание</p></div>
        <Switch label="Основное издание" on={main} disabled={Boolean(edition?.main)} onChange={setMain} />
      </div>
    </Drawer>
  );
}
