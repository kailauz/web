import { profilePageProps } from '../../../lib/profilePage';

export { default } from '../../../components/ProfilePage';

export const getServerSideProps = profilePageProps('en');
