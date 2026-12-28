import { LinkButton } from '../components/LinkButton';
import { StatusMessage } from '../components/StatusMessage';

export function ErrorPage() {
  return (
    <>
      <title>Something went wrong | Deskform</title>
      <StatusMessage
        role="alert"
        title={<h1>This page could not be opened</h1>}
        description="Check that your browser allows this site to save data, then reload the page."
        action={<LinkButton to="/">Browse products</LinkButton>}
      />
    </>
  );
}
