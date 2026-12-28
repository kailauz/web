import { fromApi } from './api';
import { storesOf } from './stores';

/** The code of an invitation, or the id of a club that the search shows. The case of the letters matters. */
const LINK = /^[A-Za-z0-9-]{1,64}$/;

/** `getServerSideProps` of `/club/[code]` and `/en/club/[code]`. */
export const clubPageProps = (lang) => async ({ params, req }) => {
  if (!LINK.test(params.code)) return { notFound: true };
  const club = await fromApi(`/site/clubs/${params.code}`, 'club_page.api_failed');
  return { props: { lang, code: params.code, club: club ?? null, dead: club === null, stores: storesOf(req.headers['user-agent']) } };
};
