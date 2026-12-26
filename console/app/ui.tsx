import Link from 'next/link';
import type { LedgerIncident } from '@/lib/api';
import { duration, logScale, type Tone } from '@/lib/timeline';
import { Glyph } from './glyphs';

const STATUS: Record<LedgerIncident['status'], { tone: Exclude<Tone, 'neutral'>; label: string }> = {
  open: { tone: 'bad', label: 'Open' },
  mitigated: { tone: 'warn', label: 'Mitigated' },
  recovered: { tone: 'ok', label: 'Recovered' },
};

/** State is an icon and a word; color only reinforces it. */
export function Status({ tone, children }: { tone: Exclude<Tone, 'neutral'>; children: React.ReactNode }) {
  return <span className={`status tone-${tone}`}><Glyph name={tone} />{children}</span>;
}

export function IncidentStatus({ status }: { status: LedgerIncident['status'] }) {
  return <Status tone={STATUS[status].tone}>{STATUS[status].label}</Status>;
}

/** One product being unreachable degrades its panel only; the rest of the page still renders. */
export function Unavailable({ error }: { error: string }) {
  return <p className="notice" role="status">Could not load this section. {error}</p>;
}

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' });
export const when = (iso?: string) => (iso ? `${DATE.format(new Date(iso))} UTC` : '—');

/** Each row draws the response itself: opened at the left edge, then mitigated, then recovered. */
export function IncidentTable({ incidents, filtered = false }: { incidents: LedgerIncident[]; filtered?: boolean }) {
  if (!incidents.length) {
    return filtered
      ? <p className="empty"><strong>No incident matches</strong>Try another status or a shorter search.</p>
      : <p className="empty"><strong>Nothing has gone wrong yet</strong>Run <code>node demo.mjs</code> to watch one incident from start to finish.</p>;
  }
  const scale = logScale(incidents.flatMap((i) => [i.timeToMitigateMs, i.timeToRecoverMs]));
  return (
    <div className="table-wrap">
      <table className="incidents">
        <thead>
          <tr>
            <th>Status</th><th>Incident</th>
            <th className="track-col"><span className="sr-only">Response, on a logarithmic scale from opened</span><div className="scale" aria-hidden="true">{scale.ticks.map((t) => <span key={t.label} style={{ left: `${t.x}%` }}>{t.label}</span>)}</div></th>
            <th className="num">Mitigated in</th><th className="num">Recovered in</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((i) => {
            const mitigated = i.timeToMitigateMs === undefined ? undefined : scale.x(i.timeToMitigateMs);
            const recovered = i.timeToRecoverMs === undefined ? undefined : scale.x(i.timeToRecoverMs);
            const label = `Mitigated in ${duration(i.timeToMitigateMs)}, recovered in ${duration(i.timeToRecoverMs)}`;
            return (
              <tr key={i.incidentId} className="link">
                <td><IncidentStatus status={i.status} /></td>
                <td className="incident-name">
                  <Link href={`/incidents/${i.incidentId}`}>{i.summary ?? i.detector ?? i.incidentId}</Link>
                  <span>{i.pipelineName ?? 'unknown pipeline'}, {when(i.openedAt)}</span>
                </td>
                <td className="track-col">
                  <div className="track" title={label}>
                    <i style={{ left: 0, width: `${recovered ?? mitigated ?? 0}%` }} />
                    {recovered !== undefined && <b className="mark-recovered" style={{ left: `${recovered}%` }} />}
                    {mitigated !== undefined && <b className="mark-mitigated" style={{ left: `${mitigated}%` }} />}
                  </div>
                </td>
                <td className="num times">{i.mitigatedAt ? duration(i.timeToMitigateMs) : 'Not mitigated'}</td>
                <td className="num times">{duration(i.timeToRecoverMs)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export const TrackLegend = () => (
  <span className="legend"><span><b className="mark-mitigated" />Mitigated</span><span><b className="mark-recovered" />Recovered</span></span>
);
