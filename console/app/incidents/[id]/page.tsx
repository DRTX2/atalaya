import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { flagAudit, flagEnv, incidentMessages, ledger, nimbusIncident, postmortem, settle, traceUrl } from '@/lib/api';
import { currentUser } from '@/lib/auth';
import { canAct } from '@/lib/roles';
import { acknowledge, resend, toggleFlag } from '../../actions';
import { ActionButton } from '../../action-button';
import { renderMarkdown } from '@/lib/markdown';
import { buildTimeline, duration, endpointName, lanes } from '@/lib/timeline';
import { IncidentStatus, Status, Unavailable, when } from '../../ui';

export const metadata: Metadata = { title: 'Incident' };

const PRODUCT = { nimbus: 'Nimbus', flagship: 'Flagship', hookrelay: 'Hookrelay', bitacora: 'Bitácora' } as const;

const relative = (at: string, origin?: string) => {
  if (!origin) return '';
  const ms = Date.parse(at) - Date.parse(origin);
  return `${ms < 0 ? '−' : '+'}${Math.abs(ms) >= 59_950 ? duration(Math.abs(ms)) : `${(Math.abs(ms) / 1000).toFixed(1)} s`}`;
};

export default async function IncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await settle(ledger(id));
  if (!record.ok) {
    if (record.error.includes('404') || record.error.includes('Not Found')) notFound();
  }
  const [nimbus, messages, markdown] = await Promise.all([settle(nimbusIncident(id)), settle(incidentMessages(id)), settle(postmortem(id))]);
  const incident = record.ok ? record.value.incident : undefined;
  const metrics = record.ok ? record.value.metrics : undefined;
  const flagKeys = (incident?.flags ?? []).map((f) => f.split('@')[0]);
  const audits = await Promise.all(flagKeys.map(async (flag) => ({ flag, result: await settle(flagAudit(flag)) })));
  const user = await currentUser();
  const operator = canAct(user);
  const flagStates = await Promise.all((incident?.flags ?? []).map(async (f) => {
    const [key, env = 'production'] = f.split('@');
    return { key, env, state: await settle(flagEnv(key, env)) };
  }));
  const failed = messages.ok ? messages.value.flatMap((m) => m.deliveries.filter((d) => d.status === 'failed').map((d) => d.id)) : [];
  const onlyOperators = operator ? undefined : 'Operators only';

  const events = buildTimeline({
    nimbus: nimbus.ok ? nimbus.value : undefined,
    audit: audits.filter((a) => a.result.ok).map((a) => ({ flag: a.flag, entries: a.result.ok ? a.result.value : [] })),
    messages: messages.ok ? messages.value : [],
    ledger: incident,
  });
  const origin = nimbus.ok ? nimbus.value.openedAt : incident?.openedAt;
  const unavailable = [nimbus, messages, ...audits.map((a) => a.result)].filter((r) => !r.ok).map((r) => (r.ok ? '' : r.error));
  const title = (nimbus.ok ? nimbus.value.summary : incident?.summary) ?? id;

  const chart = lanes(events, origin);
  const exposed = `${chart.x(incident?.mitigatedAt) ?? chart.x(incident?.recoveredAt) ?? 100}%`;
  const name = { pipeline: (nimbus.ok ? nimbus.value.pipelineName : incident?.pipelineName) ?? 'Unknown pipeline', detector: nimbus.ok ? nimbus.value.detector : incident?.detector };

  return (
    <>
      <Link href="/incidents" className="back">Back to incidents</Link>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p>{name.pipeline}, opened {when(origin)}{name.detector && <>. Detected by <code>{name.detector}</code></>}</p>
        </div>
        <div className="action">
          {incident && <IncidentStatus status={metrics!.status} />}
          <a className="button" href={traceUrl(id)} target="_blank" rel="noreferrer" title="Every product's spans for this incident, in Jaeger">Open trace</a>
        </div>
      </div>

      <dl className="milestones">
        <div><dt>{incident?.mitigatedAt ? 'to mitigate' : 'by automation'}</dt><dd>{incident?.mitigatedAt ? duration(metrics?.timeToMitigateMs) : 'Not mitigated'}</dd></div>
        <div><dt>to recover</dt><dd>{duration(metrics?.timeToRecoverMs)}</dd></div>
        {incident?.mitigatedAt && <div><dt>to restore the flag after recovery</dt><dd>{duration(metrics?.timeToRestoreMs)}</dd></div>}
      </dl>

      <section className="panel" aria-labelledby="response">
        <div className="panel-head"><h2 id="response">Response</h2><span className="muted small">Shaded: customers exposed, until mitigation</span></div>
        {chart.lanes.length > 0 && (
          <div className="lanes">
            {chart.lanes.map((lane) => (
              <div key={lane.product} className="lane">
                <span>{PRODUCT[lane.product]}</span>
                <ol style={{ '--exposed': exposed } as CSSProperties}>
                  {lane.marks.map((m, i) => (
                    <li key={i} tabIndex={0} className={`tone-${m.tone}${m.x < 15 ? ' edge-start' : m.x > 85 ? ' edge-end' : ''}`} style={{ left: `${m.x}%` }}>
                      <span>{relative(m.at, origin)}: {m.title}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            <div className="lane-axis" aria-hidden="true">{chart.ticks.map((t) => <span key={t.label} style={{ left: `${t.x}%` }}>{t.label}</span>)}</div>
          </div>
        )}
      </section>

      <div className="split">
        <section className="panel" aria-labelledby="events">
          <div className="panel-head"><h2 id="events">Events</h2></div>
          {unavailable.map((e) => <Unavailable key={e} error={e} />)}
          <ol className="log">
            {events.map((e, i) => (
              <li key={i}>
                <time dateTime={e.at} title={e.at}>{relative(e.at, origin)}</time>
                <span className="muted">{PRODUCT[e.product]}</span>
                <p>{e.title}{e.detail && <span>{e.detail}</span>}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="stack">
          <section className="panel" aria-labelledby="respond">
            <div className="panel-head"><h2 id="respond">Respond</h2></div>
            <div className="panel-body actions">
              <ActionButton action={acknowledge.bind(null, id)} label="Acknowledge" tone="primary" disabled={!operator || !nimbus.ok || nimbus.value.status !== 'open'} title={onlyOperators ?? (nimbus.ok && nimbus.value.status !== 'open' ? `Already ${nimbus.value.status}` : undefined)} />
              {flagStates.map(({ key, env, state }) => state.ok && (
                <ActionButton key={key + env} action={toggleFlag.bind(null, id, key, env, !state.value.enabled)} tone={state.value.enabled ? 'danger' : undefined}
                  confirm={`${state.value.enabled ? 'Turn off' : 'Turn on'} in ${env}?`}
                  label={`${state.value.enabled ? 'Turn off' : 'Turn on'} ${key}`} disabled={!operator} title={onlyOperators ?? `${key} is ${state.value.enabled ? 'on' : 'off'} in ${env}`} />
              ))}
              {failed.length > 0 && <ActionButton action={resend.bind(null, id, failed)} label={`Resend ${failed.length} failed deliver${failed.length > 1 ? 'ies' : 'y'}`} disabled={!operator} title={onlyOperators} />}
              <p className="muted small">{operator ? <>Recorded in the <Link href="/audit">audit log</Link> under your name.</> : 'You can view this incident. Acting on it needs the operator role.'}</p>
            </div>
          </section>
          {nimbus.ok && nimbus.value.evidence && (
            <section className="panel" aria-labelledby="evidence">
              <div className="panel-head"><h2 id="evidence">Why Nimbus alerted</h2></div>
              <div className="panel-body">
                <dl className="facts">
                  <dt>Messages waiting</dt><dd>{nimbus.value.evidence.visibleMessages}</dd>
                  <dt>Oldest message</dt><dd>{duration(nimbus.value.evidence.oldestMessageSeconds * 1000)}</dd>
                  <dt>Consumer invocations</dt><dd>{nimbus.value.evidence.lambdaInvocations}</dd>
                  <dt>Consumer errors</dt><dd>{nimbus.value.evidence.lambdaErrors}</dd>
                  <dt>Dead letters</dt><dd>{nimbus.value.evidence.dlqMessages}</dd>
                </dl>
              </div>
            </section>
          )}
          {messages.ok && messages.value.length > 0 && (
            <section className="panel" aria-labelledby="notifications">
              <div className="panel-head"><h2 id="notifications">Notifications</h2></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Event</th><th>Sent to</th><th>Result</th></tr></thead>
                  <tbody>
                    {messages.value.flatMap((m) => m.deliveries.map((d) => (
                      <tr key={m.id + d.endpointUrl}>
                        <td>{m.eventType.replace('incident.', '')}</td>
                        <td>{endpointName(d.endpointUrl)}</td>
                        <td>{d.status === 'succeeded' ? <Status tone="ok">Delivered</Status> : d.status === 'failed' ? <Status tone="bad">Dead letter</Status> : <Status tone="warn">Retrying</Status>}</td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>

      <details className="panel disclosure" style={{ marginTop: '1.5rem' }}>
        <summary>Postmortem draft</summary>
        {markdown.ok && <a className="button" href={`/incidents/${id}/postmortem`} download>Download Markdown</a>}
        {markdown.ok ? <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown.value) }} /> : <Unavailable error={markdown.error} />}
      </details>
    </>
  );
}
