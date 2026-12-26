import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="page-head">
      <div>
        <h1>Nothing here</h1>
        <p>The incident may belong to another environment, or the link is incomplete.</p>
        <p><Link className="button" href="/incidents">See all incidents</Link></p>
      </div>
    </div>
  );
}
