import { LinkButton } from '../components/LinkButton';
import { StatusMessage } from '../components/StatusMessage';

export function NotFoundPage() {
  return (
    <>
      <title>Page not found | Deskform</title>
      <StatusMessage
        title={<h1>Page not found</h1>}
        action={<LinkButton to="/">Browse products</LinkButton>}
      />
    </>
  );
}
