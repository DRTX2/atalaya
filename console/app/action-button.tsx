'use client';
import { useActionState, useState } from 'react';
import type { ActionResult } from './actions';

/** A server action behind a button, with its result announced in place. `confirm` asks a second time first. */
export function ActionButton({ action, label, disabled, title, tone, confirm }: { action: (prev: ActionResult) => Promise<ActionResult>; label: string; disabled?: boolean; title?: string; tone?: 'primary' | 'danger'; confirm?: string }) {
  const [asking, setAsking] = useState(false);
  const [result, run, pending] = useActionState(async (prev: ActionResult) => {
    setAsking(false);
    return action(prev);
  }, null);
  const className = `button${tone ? ` ${tone}` : ''}`;
  return (
    <form action={run} className="action">
      {confirm && asking ? (
        <>
          <span>{confirm}</span>
          <button type="submit" className={className} disabled={pending} autoFocus>Yes, {label.toLowerCase().startsWith('turn off') ? 'turn off' : 'turn on'}</button>
          <button type="button" className="button" onClick={() => setAsking(false)}>Cancel</button>
        </>
      ) : (
        <button type={confirm ? 'button' : 'submit'} className={className} disabled={disabled || pending} title={title} onClick={confirm ? () => setAsking(true) : undefined}>{pending ? 'Working…' : label}</button>
      )}
      <span role="status" className={result ? (result.ok ? 'tone-ok' : 'tone-bad') : undefined}>{result?.message}</span>
    </form>
  );
}
