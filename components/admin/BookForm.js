import { jpegOf } from '../../lib/admin/image';
import { LANGUAGES } from '../../lib/admin/labels';
import { languageName } from '../../lib/admin/shape';
import { useAdmin } from '../../lib/admin/store';
import { Genres } from './Genres';
import { Button, Cover, Field, Input, Select, cx } from './ui';

export const editable = ({ title, author, year, pages, language, isbn, series, genres, description, cover }) => ({ title, author, year: year ?? '', pages: pages ?? '', language, isbn, series, genres, description, cover });
/** What to tell the person before a book or an edition is saved; the server checks the same. */
export function bookError(draft) {
  if (!draft.title.trim()) return 'Впишите название';
  if (draft.author !== undefined && !draft.author.trim()) return 'Впишите автора';
  if (draft.pages !== '' && !(Number.isInteger(Number(draft.pages)) && draft.pages > 0 && draft.pages <= 20000)) return 'Число страниц: от 1 до 20 000';
  if (draft.year !== '' && !Number.isInteger(Number(draft.year))) return 'Год пишется цифрами';
  const isbn = draft.isbn.replace(/[\s-]/g, '');
  if (isbn && !/^(\d{9}[\dXx]|\d{13})$/.test(isbn)) return 'В ISBN 10 или 13 цифр';
  return null;
}
const whole = (value) => (String(value).trim() ? Number(value) : null);
const sent = ({ cover, picture, link, ...fields }) => Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, key === 'year' || key === 'pages' ? whole(value) : typeof value === 'string' ? value.trim() : value]));
/** What was changed on the form since `was`, as the API takes it: a field nobody touched is not sent, so it cannot undo the work of somebody else. The cover is a file (`picture`) or a source's own (`link`). */
export function changesOf(draft, was) {
  const before = was ? sent(was) : {};
  return { ...Object.fromEntries(Object.entries(sent(draft)).filter(([key, value]) => String(value ?? '') !== String(before[key] ?? ''))), ...(draft.picture ? { cover: draft.picture } : draft.link ? { cover_url: draft.link } : {}) };
}

export function CoverField({ draft, set, width, empty, labels, onFind, finding, canFind = true, children }) {
  const { say } = useAdmin();
  const choose = async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      const picture = await jpegOf(file);
      set((current) => ({ ...current, picture, link: undefined, cover: `data:image/jpeg;base64,${picture}` }));
    } catch (error) {
      say(error.message);
    }
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Cover src={draft.cover} width={width} empty={empty} />
      <label className={cx('btn white mid full')} style={{ cursor: 'pointer' }}>{labels[0]}<input type="file" accept="image/*" hidden onChange={choose} /></label>
      {labels[1] && <Button look="white mid full" busy={finding} disabled={Boolean(draft.cover) || !canFind} onClick={onFind}>{labels[1]}</Button>}
      {children}
    </div>
  );
}
export function LanguageSelect({ value, onChange }) {
  return <Select look="full" value={value} onChange={onChange} options={LANGUAGES.some(([code]) => code === value) ? LANGUAGES : [...LANGUAGES, [value, languageName(value)]]} />;
}
export function BookForm({ draft, set, full }) {
  const field = (name) => ({ value: draft[name], onChange: (value) => set({ ...draft, [name]: value }) });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: full ? 14 : 12, minWidth: 0 }}>
      <Field label="Название"><Input {...field('title')} /></Field>
      <Field label="Автор"><Input {...field('author')} /></Field>
      <div className={cx(full && 'trio')} style={full ? undefined : { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Год"><Input {...field('year')} inputMode="numeric" /></Field>
        <Field label="Страниц"><Input {...field('pages')} inputMode="numeric" /></Field>
        {full && <Field label="Язык"><LanguageSelect {...field('language')} /></Field>}
      </div>
      {full && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="ISBN, по желанию"><Input {...field('isbn')} placeholder="Не указан" /></Field>
            <Field label="Серия и номер"><Input {...field('series')} placeholder="Не указана" /></Field>
          </div>
          <Genres value={draft.genres} onChange={(genres) => set({ ...draft, genres })} />
          <Field label="О книге"><Input {...field('description')} look="tall" rows={3} /></Field>
        </>
      )}
    </div>
  );
}
