import { postPageProps } from '../../../lib/postPage';

export { default } from '../../../components/BookPage';

export const getServerSideProps = postPageProps('book', 'en');
