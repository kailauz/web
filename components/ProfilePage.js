import styles from '../styles/LinkPage.module.css';
import LinkPage from './LinkPage';
import PageActions from './PageActions';

const copy = {
  ru: { after: 'После установки откройте профиль отсюда', closed: 'Профиль можно посмотреть только в приложении.' },
  en: { after: 'Once installed, open the profile from here', closed: 'This profile can only be viewed in the app.' },
};

/** Where a profile link leads without the app (boards `link-site-profile`, `link-site-profile-closed`, `link-site-profile-desktop`). */
export default function ProfilePage({ lang, handle, profile, stores }) {
  const t = copy[lang];
  const nick = `@${handle}`;
  const archetype = profile?.archetype;

  return (
    <LinkPage lang={lang} tone="profile" path={`/u/${encodeURIComponent(handle)}`} type="profile" title={profile ? `${profile.display_name} (${nick}) — Kailauz` : `${nick} — Kailauz`}
      description={profile ? archetype?.title : t.closed} art={archetype ? `/archetypes/${archetype.code}.webp` : undefined}
      actions={<PageActions lang={lang} stores={stores} open={`kailauz://social/profile/${encodeURIComponent(handle)}`} after={t.after} />}>
      <h1>{profile ? profile.display_name : nick}</h1>
      <p>{profile ? nick : t.closed}</p>
      {archetype ? <p className={styles.strong}>{archetype.title}</p> : null}
    </LinkPage>
  );
}
