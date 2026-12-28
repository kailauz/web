import { postPageProps } from '../../../lib/postPage';

export { default } from '../../../components/ShelfPage';

export const getServerSideProps = postPageProps('shelf', 'en');
