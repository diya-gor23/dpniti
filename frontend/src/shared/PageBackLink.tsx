import { Link } from 'react-router-dom';

export function PageBackLink({
  to = '/dashboard.html',
  children = '← Back to Dashboard',
}: {
  to?: string;
  children?: string;
}) {
  return <Link className="page-back-link" to={to}>{children}</Link>;
}
