import Link from 'next/link';
import { deadLetterCount, deliveryStats, flags, latestGameDay, listIncidents, pipelines, settle, UI } from '@/lib/api';
import { duration, percentiles } from '@/lib/timeline';
import { Glyph, type GlyphName } from './glyphs';
import { IncidentTable, TrackLegend, Unavailable, when } from './ui';

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

export default async function Overview() {
  const [incidents, stats, dlq, flagList, watched, gameDay] = await Promise.all([
    settle(listIncidents(50)), settle(deliveryStats()), settle(deadLetterCount()), settle(flags()), settle(pipelines()), settle(latestGameDay()),
  ]);
  const items = incidents.ok ? incidents.value : [];
  const ttm = percentiles(items.filter((i) => i.mitigatedAt).map((i) => i.timeToMitigateMs!));
  const ttr = percentiles(items.filter((i) => i.recoveredAt).map((i) => i.timeToRecoverMs!));
  const unresolved = items.filter((i) => i.status !== 'recovered');
  const gd = gameDay.ok ? gameDay.value : null;
  const passed = gd?.experiments.filter((x) => x.status === 'passed').length ?? 0;

  // Where the platform is right now: watching, or at the stage the newest unresolved incident waits for.
  const stage: GlyphName = !unresolved.length ? 'detect' : unresolved[0].status === 'open' ? 'mitigate' : 'recover';
  const steps: { glyph: GlyphName; title: string; does: string; now: string; up: boolean; href?: string }[] = [
    { glyph: 'detect', title: 'Detect', does: 'Nimbus', now: watched.ok ? `${plural(watched.value.length, 'pipeline')} watched` : 'Unreachable', up: watched.ok, href: UI.nimbus },
    { glyph: 'mitigate', title: 'Mitigate', does: 'Flagship', now: flagList.ok ? `${plural(flagList.value.length, 'flag')} ready to switch` : 'Unreachable', up: flagList.ok, href: UI.flagship },
    { glyph: 'notify', title: 'Notify', does: 'Hookrelay', now: stats.ok ? `${plural(stats.value.succeeded, 'delivery', 'deliveries')} today` : 'Unreachable', up: stats.ok, href: UI.hookrelay },
    { glyph: 'recover', title: 'Recover', does: 'Nimbus and Flagship', now: 'Flags restored automatically', up: watched.ok && flagList.ok },
    { glyph: 'learn', title: 'Learn', does: 'Bitácora', now: incidents.ok ? `${plural(items.length, 'postmortem')} drafted` : 'Unreachable', up: incidents.ok, href: UI.bitacora },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{!incidents.ok ? 'Incident history is unreachable' : unresolved.length ? `${plural(unresolved.length, 'incident')} in progress` : 'All clear'}</h1>
          <p>{items[0] ? `Last incident opened ${when(items[0].openedAt)}.` : 'No incidents recorded.'}</p>
        </div>
      </div>

      <ol className="route" aria-label="How an incident is handled">
        {steps.map((s) => (
          <li key={s.title} className={!s.up ? 'down' : s.glyph === stage ? 'active' : undefined} aria-current={s.glyph === stage ? 'step' : undefined}>
            <span className="glyph"><Glyph name={s.glyph} /></span>
            <strong>{s.title}</strong>
            <p>{s.href ? <a href={s.href} target="_blank" rel="noreferrer">{s.does}</a> : s.does}</p>
            <p>{s.now}</p>
          </li>
        ))}
      </ol>

      <dl className="figures">
        <div className="lead"><dt>Median time to mitigate</dt><dd>{duration(ttm.p50)}</dd></div>
        <div><dt>95% mitigated within</dt><dd>{duration(ttm.p95)}</dd></div>
        <div><dt>Median time to recover</dt><dd>{duration(ttr.p50)}</dd></div>
        <div><dt>Webhooks delivered</dt><dd>{stats.ok && stats.value.successRate !== null ? `${(stats.value.successRate * 100).toFixed(1)}%` : '—'}</dd></div>
        <div><dt>Waiting for replay</dt><dd>{dlq.ok ? dlq.value : '—'}</dd></div>
        <div><dt><Link href="/game-days">Last game day</Link></dt><dd>{gd ? `${passed} of ${gd.experiments.length}` : '—'}</dd></div>
      </dl>

      <section className="panel" aria-labelledby="recent">
        <div className="panel-head"><h2 id="recent">Recent incidents</h2><TrackLegend /></div>
        {incidents.ok ? <IncidentTable incidents={items.slice(0, 8)} /> : <Unavailable error={incidents.error} />}
        {items.length > 8 && <div className="panel-body" style={{ paddingTop: '1rem' }}><Link href="/incidents">See all {items.length} incidents</Link></div>}
      </section>
    </>
  );
}
