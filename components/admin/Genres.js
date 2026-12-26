import { useEffect, useRef, useState } from 'react';
import { useAdmin } from '../../lib/admin/store';
import { Button, Field, Input, cx } from './ui';

const plain = (text) => text.toLowerCase().replace(/ё/g, 'е').trim();

/** The genres of a book: taken off by a click, added from a list that narrows as the person types. */
export function Genres({ value, onChange }) {
  const { genreName } = useAdmin();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const opener = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => { if (!box.current.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const close = () => { setOpen(false); opener.current.focus(); };
  return (
    <div className={cx('field')}>
      <span>Жанры</span>
      <div ref={box} className={cx('genres')}>
        {value.map((item) => <button key={item} type="button" className={cx('chip')} aria-label={`Убрать жанр ${genreName(item)}`} onClick={() => onChange(value.filter((other) => other !== item))}>{genreName(item)} ✕</button>)}
        <button ref={opener} type="button" className={cx('chip pickChip')} aria-label="Добавить жанр" aria-expanded={open} onClick={() => setOpen(!open)}>＋ Жанр</button>
        {open && <GenrePop chosen={value} onClose={close} onPick={(key) => { onChange([...value, key]); close(); }} />}
      </div>
    </div>
  );
}
function GenrePop({ chosen, onClose, onPick }) {
  const { genres, addGenre } = useAdmin();
  const [text, setText] = useState('');
  const [english, setEnglish] = useState('');
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const list = useRef(null);
  const same = genres.filter((item) => plain(item.name).includes(plain(text)));
  const found = same.filter((item) => !chosen.includes(item.key));
  const missing = !same.length;
  const ready = missing && text.trim() && english.trim() && !busy;
  useEffect(() => { list.current?.children[at]?.scrollIntoView({ block: 'nearest' }); }, [at]);
  const add = async () => {
    if (!ready) return;
    setBusy(true);
    const genre = await addGenre(text.trim(), english.trim());
    setBusy(false);
    if (genre) onPick(genre.key);
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape') onClose();
    else if (event.key === 'Enter' && missing) add();
    else if (event.key === 'Enter' && found[at] && event.target.tagName === 'INPUT') onPick(found[at].key);
    else if (event.key === 'ArrowDown') setAt(Math.min(at + 1, found.length - 1));
    else if (event.key === 'ArrowUp') setAt(Math.max(at - 1, 0));
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <div className={cx('pop genrePop')} onKeyDown={onKeyDown}>
      <div className={cx(missing && 'genreNew')}>
        <Input autoFocus aria-label="Жанр" maxLength={60} value={text} onChange={(next) => { setText(next); setAt(0); list.current?.scrollTo(0, 0); }} />
        {missing ? (
          <>
            <p className={cx('s t3')}>Такого жанра нет</p>
            <Field label="По-английски"><Input maxLength={60} value={english} onChange={setEnglish} /></Field>
            <Button look="mid full" busy={busy} disabled={!ready} onClick={add}>Добавить жанр</Button>
          </>
        ) : (
          <div ref={list} className={cx('genreList')}>
            {found.map((item, index) => <button key={item.key} type="button" tabIndex={-1} className={cx('popItem', index === at && 'on')} onPointerMove={() => setAt(index)} onClick={() => onPick(item.key)}>{item.name}</button>)}
            {!found.length && <p className={cx('s t3')} style={{ padding: '10px 12px' }}>Ничего не нашли</p>}
          </div>
        )}
      </div>
    </div>
  );
}
