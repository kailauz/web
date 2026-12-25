const API_URL = process.env.KAILAUZ_API_URL || 'https://kailauz-api-fda8ac9e4f42.herokuapp.com/v1';
const API_TIMEOUT_MS = 5000;

/** The nick's rule of the API: Latin or Cyrillic letters, digits and «_», 3 to 20 characters. */
const HANDLE = /^[a-z0-9_а-яё]{3,20}$/;

/** An open profile, or null: a hidden one, a deleted one and a nick nobody has are one and the same for the page. */
async function openProfile(handle, lang) {
  try {
    const response = await fetch(`${API_URL}/site/profiles/${encodeURIComponent(handle)}?language=${lang}`, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    if (response.ok) return await response.json();
    if (response.status !== 404) console.error('profile_page.api_failed', { status: response.status });
  } catch (error) {
    console.error('profile_page.api_failed', { reason: error.name });
  }
  return null;
}

/** `getServerSideProps` of `/u/[handle]` and `/en/u/[handle]`. */
export const profilePageProps = (lang) => async ({ params }) => {
  const handle = params.handle.replace(/^@/, '').toLowerCase();
  if (!HANDLE.test(handle)) return { notFound: true };
  return { props: { lang, handle, profile: await openProfile(handle, lang) } };
};
