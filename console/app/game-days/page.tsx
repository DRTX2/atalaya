import type { Metadata } from 'next';
import { latestGameDay, settle } from '@/lib/api';
import { duration } from '@/lib/timeline';
import { Glyph } from '../glyphs';
import { Status, Unavailable, when } from '../ui';

export const metadata: Metadata = { title: 'Game days' };

const RESULT = { passed: ['ok', 'Passed'], failed: ['bad', 'Failed'], aborted: ['warn', 'Aborted'], error: ['bad', 'Error'] } as const;

export default async function GameDays() {
  const report = await settle(latestGameDay());
  const gd = report.ok ? report.value : null;
  const passed = gd?.experiments.filter((x) => x.status === 'passed').length ?? 0;
  const ranAt = gd?.experiments[0]?.startedAt;
  const longest = Math.max(1, ...(gd?.experiments.map((x) => x.durationMs) ?? []));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{gd ? `${passed} of ${gd.experiments.length} experiments passed` : 'Game days'}</h1>
          <p>Each experiment breaks one part of the platform on purpose, then checks that the rest kept its promise.{ranAt && ` Last run ${when(ranAt)}.`}</p>
        </div>
      </div>

      {!report.ok && <section className="panel"><Unavailable error={report.error} /></section>}
      {report.ok && !gd && <section className="panel"><p className="empty"><strong>No game day yet</strong>Run <code>node chaos/run.mjs</code> to start one.</p></section>}

      {gd && (
        <section className="panel experiments" aria-label="Experiments">
          <div className="panel-head"><h2>Experiments</h2><span className="muted small">Bar: how long the experiment ran</span></div>
          {gd.experiments.map((x) => {
            const [tone, label] = RESULT[x.status as keyof typeof RESULT] ?? RESULT.error;
            return (
              <details key={x.name} className="experiment" open={x.status !== 'passed'}>
                <summary>
                  <Status tone={tone}>{label}</Status>
                  <strong>{x.title}</strong>
                  <div className="bar-cell" aria-hidden="true"><div className="bar" style={{ width: `${(100 * x.durationMs) / longest}%` }} /></div>
                  <span className="num muted">{duration(x.durationMs)}</span>
                </summary>
                <div className="experiment-body">
                  <div>
                    <h3>What we expected</h3>
                    <p>{x.hypothesis}</p>
                    <h3 style={{ marginTop: '1rem' }}>What we broke</h3>
                    <ul>
                      {x.faults.map((f, i) => (
                        <li key={i}><code>{f.link}</code> {f.type}{f.ms ? `, ${f.ms} ms added` : ''}{f.seconds ? `, for ${f.seconds} s` : f.until ? `, until ${f.until}` : ''}</li>
                      ))}
                    </ul>
                    {x.abortReason && <p className="tone-warn" style={{ marginTop: '1rem' }}>Aborted: {x.abortReason}</p>}
                  </div>
                  <div>
                    <h3>What happened</h3>
                    <ul>
                      {x.checks.map((c, i) => (
                        <li key={i} className="check">
                          <span className={c.ok ? 'tone-ok' : 'tone-bad'}><Glyph name={c.ok ? 'ok' : 'bad'} /><span className="sr-only">{c.ok ? 'Passed' : 'Failed'}</span></span>
                          <span>{c.ok ? c.observed : `${c.probe} not observed`} <span className="muted">(allowed {c.withinSeconds} s)</span></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
            );
          })}
        </section>
      )}
    </>
  );
}
