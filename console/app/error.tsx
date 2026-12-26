'use client';
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-head">
      <div>
        <h1>This page could not be loaded</h1>
        <p>The products keep responding to incidents on their own. {error.digest && <>If it happens again, search the console logs for <code>{error.digest}</code>.</>}</p>
        <p><button type="button" className="button primary" onClick={reset}>Try again</button></p>
      </div>
    </div>
  );
}
