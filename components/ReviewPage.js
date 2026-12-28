import styles from '../styles/LinkPage.module.css';
import LinkPage from './LinkPage';
import PageActions from './PageActions';

const copy = {
  ru: { review: 'Отзыв', dead: 'Отзыв недоступен', after: 'После установки откройте отзыв отсюда', rated: 'оценка', of: 'из 5', spoiler: 'Спойлер' },
  en: { review: 'Review', dead: 'Review unavailable', after: 'Once installed, open the review from here', rated: 'rated', of: 'out of 5', spoiler: 'Spoiler' },
};
/** The palettes of the app's avatars (`systemAvatarPalettes`), by the number the API gives the reader. */
const AVATARS = [['#E9DDF2', '#59416B'], ['#F3DEE1', '#783D50'], ['#DDEAF0', '#315567'], ['#F3E6C8', '#684A28'], ['#DDE9DA', '#36553E'], ['#F1D7E4', '#75435D'], ['#F4DED2', '#71483A'], ['#DFE0F3', '#494B72'], ['#DCEDE5', '#315849'], ['#DCE6F3', '#3F5270'], ['#EDE2D5', '#624A39'], ['#E7D9ED', '#5D426B']];
const STAR = 'm12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z';
/** Stands for the hidden words, blurred: the spoiler itself is not on the page. */
const FILLER = 'слово за словом и так до конца ';
const veil = (length) => FILLER.repeat(Math.ceil(length / FILLER.length)).slice(0, length);

function Stars({ value, label }) {
  return (
    <div className={styles.stars} role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map((index) => {
        const share = Math.max(0, Math.min(1, value - index)) * 100;
        return (
          <svg key={index} width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <defs><linearGradient id={`star-${index}`}><stop offset={`${share}%`} stopColor="#E8C98A" /><stop offset={`${share}%`} stopColor="#fff" stopOpacity=".28" /></linearGradient></defs>
            <path fill={`url(#star-${index})`} d={STAR} />
          </svg>
        );
      })}
    </div>
  );
}

/** Where a link to a review leads without the app (boards `link-site-review`, `link-site-review-desktop`). Ratings are kept out of ten and shown out of five. */
export default function ReviewPage({ lang, id, data, dead, stores }) {
  const t = copy[lang];
  const number = new Intl.NumberFormat(lang);
  const rating = data?.rating ? data.rating / 2 : null;
  const name = data?.book?.title ?? (dead ? t.dead : t.review);
  const [background, ink] = AVATARS[data?.avatar_palette] ?? AVATARS[0];
  const date = data ? new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(data.published_at)) : null;

  return (
    <LinkPage lang={lang} tone={dead ? 'dead' : 'review'} path={`/review/${id}`} type="article" title={`${name} — Kailauz`}
      description={data ? `${t.review} @${data.handle}${rating ? ` · ${t.rated} ${number.format(rating)}` : ''}` : undefined} image={data?.book?.cover_url}
      actions={<PageActions lang={lang} stores={stores} open={dead ? null : `kailauz://social/review/${id}`} after={t.after} />}
      below={data ? <article className={styles.review}>
        <div className={styles.by}>
          <i aria-hidden="true" style={{ background, color: ink }}>{[...(data.display_name.trim() || '?')][0].toLocaleUpperCase()}</i>
          <p><b>{data.display_name}</b><span>@{data.handle} · {date}</span></p>
        </div>
        {rating ? <Stars value={rating} label={`${number.format(rating)} ${t.of}`} /> : null}
        <p>{data.segments.map((segment, index) => segment.hidden
          ? <span key={index} role="img" aria-label={t.spoiler} className={styles.veil}>{veil(segment.hidden)}</span> : segment.text)}</p>
      </article> : null}>
      {data?.book?.cover_url ? <img className={styles.cover} src={data.book.cover_url} alt="" width="180" height="270" /> : null}
      <h1>{name}</h1>
      {data?.book?.author ? <p>{data.book.author}</p> : null}
    </LinkPage>
  );
}
