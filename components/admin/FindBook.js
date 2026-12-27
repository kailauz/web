import { useState } from 'react';
import { api } from '../../lib/admin/api';
import { number } from '../../lib/admin/labels';
import { sourceName } from '../../lib/admin/shape';
import { useAdmin } from '../../lib/admin/store';
import { bookError, changesOf } from './BookForm';
import { Button, Cover, Switch, cx } from './ui';

const LABEL = { publisher: 'Издательство', pages: 'Страниц', isbn: 'ISBN', genres: 'Жанры', description: 'О книге', year: 'Год' };
const ORDER = Object.keys(LABEL);
const from = (source) => (source === 'ai' ? 'Написал ИИ по данным источников' : sourceName(source));
/** Where it is from; what was found on the web is shown by its pages, to look at before it is taken. */
const origin = ({ source, sources = [source], links = [] }) => (links.length ? <>{source === 'ai' && `${from('ai')}: `}{links.map((url, index) => <span key={url}>{index > 0 && ', '}<a href={url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>{new URL(url).hostname.replace(/^www\./, '')}</a></span>)}</> : sources.map(from).join(', '));
const same = (one, other) => (Array.isArray(one) ? [...one].sort().join() === [...(other || [])].sort().join() : String(one) === String(other ?? ''));

/** What was found and the form does not have yet: covers and texts to choose from, the rest by the row. */
function offerOf({ covers, descriptions, fields }, draft, book, edition) {
  const main = edition || book.editions.find((item) => item.main);
  const now = { ...draft, publisher: draft.publisher ?? main?.publisher };
  const texts = descriptions.filter((item) => item.text !== draft.description?.trim());
  const rows = fields.filter(({ field, values }) => (field !== 'publisher' || main) && !(values.length === 1 && same(values[0], now[field]))).map((item) => ({ ...item, now: now[item.field] }));
  // One text needs no choice: it is a row like the others.
  if (texts.length === 1) rows.push({ field: 'description', values: [texts[0].text], source: texts[0].source, links: texts[0].links, now: draft.description });
  const offer = {
    covers: covers.filter((item) => item.url !== draft.cover && item.url !== draft.link), texts: texts.length > 1 ? texts : [],
    rows: rows.sort((a, b) => (a.values.length > 1) - (b.values.length > 1) || ORDER.indexOf(a.field) - ORDER.indexOf(b.field)),
  };
  return offer.covers.length || offer.texts.length || offer.rows.length ? offer : null;
}
/** What is taken at first: all that is known for sure, but no cover or text in the place of one the book has, and nothing from the web in the place of what the reader wrote. */
const firstChoice = (offer, draft) => ({
  cover: draft.cover ? null : offer.covers[0]?.url ?? null, text: draft.description?.trim() ? null : offer.texts[0]?.text ?? null,
  rows: offer.rows.filter((row) => row.values.length === 1 && !((row.field === 'description' || row.links) && row.now)).map((row) => row.field),
});

/** «Проверить с ИИ» for a book, or for one `edition` of it: the button, what was found with its two buttons, and the note when nothing was. What is taken goes to the form; saving stays with the person. */
export function useFinder(book, draft, setDraft, edition) {
  const { say, genreName } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [offer, setOffer] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [missed, setMissed] = useState(false);
  const find = async () => {
    const error = edition ? bookError(draft) : !draft.title.trim() ? 'Впишите название' : !draft.author.trim() && 'Впишите автора';
    if (error) { say(error); return; }
    const [path, body] = edition ? [`editions/${edition}/find`, changesOf({ ...draft, picture: undefined, link: undefined })] : [`books/${book.id}/find`, { title: draft.title.trim(), author: draft.author.trim(), isbn: draft.isbn.trim() }];
    setBusy(true);
    setMissed(false);
    try {
      let found = await api('POST', path, body);
      // The catalogs know nothing of it: the web may.
      if (!found.covers.length && !found.descriptions.length && !found.fields.length) found = await api('POST', path, { ...body, web: true });
      const next = offerOf(found, draft, book, edition);
      setOffer(next);
      setChosen(next && firstChoice(next, draft));
      setMissed(!next);
    } catch (error) {
      say(error.message);
    }
    setBusy(false);
  };
  const take = () => {
    const cover = offer.covers.find((item) => item.url === chosen.cover);
    const values = Object.fromEntries(offer.rows.filter((row) => chosen.rows.includes(row.field)).map((row) => [row.field, row.values[0]]));
    setDraft((current) => ({ ...current, ...values, ...(chosen.text ? { description: chosen.text } : {}), ...(cover ? { cover: cover.picture, link: cover.url, picture: undefined } : {}) }));
    setOffer(null);
  };
  const nothingChosen = chosen && !chosen.cover && !chosen.text && !chosen.rows.length;
  return {
    button: book && <Button look="white mid full" busy={busy} onClick={find}>Проверить с ИИ</Button>,
    nothing: missed && <div className={cx('card')} style={{ background: '#FAF8F4' }}><p className={cx('b')}>Ничего не нашли</p></div>,
    offer: offer && <Offer offer={offer} chosen={chosen} set={setChosen} genreName={genreName} />,
    footer: offer && <><Button disabled={nothingChosen} onClick={take}>Взять выбранное</Button><Button look="white" onClick={() => setOffer(null)}>Не брать</Button></>,
  };
}

function Offer({ offer, chosen, set, genreName }) {
  // A second click takes the choice back: the book may stay without a cover.
  const choose = (key, value) => set({ ...chosen, [key]: chosen[key] === value ? null : value });
  const toggle = (field) => set({ ...chosen, rows: chosen.rows.includes(field) ? chosen.rows.filter((other) => other !== field) : [...chosen.rows, field] });
  const words = (field, value) => (field === 'genres' ? value.map(genreName).join(', ') : field === 'pages' ? number(value) : value);
  return (
    <>
      {offer.covers.length > 0 && (
        <div>
          <p className={cx('c t3')} style={{ marginBottom: 8 }}>Обложка</p>
          <div className={cx('coverChoices')} role="radiogroup" aria-label="Обложка">
            {offer.covers.map((item) => (
              <button key={item.url} type="button" role="radio" aria-checked={item.url === chosen.cover} aria-label={from(item.source)} className={cx('coverChoice', item.url === chosen.cover && 'on')} onClick={() => choose('cover', item.url)}>
                <span><Cover src={item.picture} width={96} /></span><span className={cx('radio', item.url === chosen.cover && 'on')} /><span className={cx('s accent')}>{from(item.source)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {offer.texts.length > 0 && (
        <div>
          <p className={cx('c t3')} style={{ marginBottom: 8 }}>О книге</p>
          <div role="radiogroup" aria-label="О книге" style={{ display: 'grid', gap: 8 }}>
            {offer.texts.map((item) => (
              <button key={item.text} type="button" role="radio" aria-checked={item.text === chosen.text} className={cx('choice', item.text === chosen.text && 'on')} onClick={() => choose('text', item.text)}>
                <span className={cx('radio')} /><span><p>{item.text}</p><p className={cx('s accent')} style={{ marginTop: 4 }}>{from(item.source)}</p></span>
              </button>
            ))}
          </div>
        </div>
      )}
      {offer.rows.length > 0 && (
        <div className={cx('card')} style={{ padding: '4px 20px 8px' }}>
          <div className={cx('compare found head c t3')}><span /><span>Сейчас</span><span>Нашёл ИИ</span><span>Взять</span></div>
          {offer.rows.map(({ field, values, now, ...known }) => {
            const on = chosen.rows.includes(field), differ = values.length > 1, was = now && String(now) ? words(field, now) : '';
            return (
              <div key={field} className={cx('compare found')}>
                <span className={cx('s t3')}>{LABEL[field]}</span><span className={cx(on && was ? 'was' : 't3')}>{was || 'Не указано'}</span>
                <span style={{ minWidth: 0 }}><p className={cx('b')}>{values.map((value) => words(field, value)).join(' или ')}</p><p className={cx('s accent')} style={{ marginTop: 4 }}>{differ && 'Источники расходятся, проверьте сами'}{differ && known.links && ': '}{(!differ || known.links) && origin(known)}</p></span>
                <Switch on={on} disabled={differ} onChange={() => toggle(field)} label={`Взять: ${LABEL[field]}`} />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
