import { fromApi } from './api';
import { storesOf } from './stores';

/** The nick's rule of the API: Latin or Cyrillic letters, digits and «_», 3 to 20 characters. */
const HANDLE = /^[a-z0-9_а-яё]{3,20}$/;

/**
 * `getServerSideProps` of `/u/[handle]` and `/en/u/[handle]`. Without a profile the page is the same for a hidden one, a deleted one
 * and a nick nobody has.
 */
export const profilePageProps = (lang) => async ({ params, req }) => {
  const handle = params.handle.replace(/^@/, '').toLowerCase();
  if (!HANDLE.test(handle)) return { notFound: true };
  const profile = await fromApi(`/site/profiles/${encodeURIComponent(handle)}?language=${lang}`, 'profile_page.api_failed');
  return { props: { lang, handle, profile: profile ?? null, stores: storesOf(req.headers['user-agent']) } };
};
