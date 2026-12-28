import { fromApi } from './api';
import { storesOf } from './stores';

const ID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const API_PATH = { shelf: 'shelves', review: 'reviews', book: 'books' };

/**
 * `getServerSideProps` of `/shelf/[id]`, `/review/[id]`, `/book/[id]` and the same under `/en`. `dead`: deleted, hidden or never there,
 * which look the same. Without an answer from the API the page still leads into the app.
 */
export const postPageProps = (kind, lang) => async ({ params, req }) => {
  if (!ID.test(params.id)) return { notFound: true };
  const id = params.id.toLowerCase();
  const data = await fromApi(`/site/${API_PATH[kind]}/${id}?language=${lang}`, `${kind}_page.api_failed`);
  return { props: { lang, id, data: data ?? null, dead: data === null, stores: storesOf(req.headers['user-agent']) } };
};
