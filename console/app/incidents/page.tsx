import type { Metadata } from 'next';
import Link from 'next/link';
import { listIncidents, settle } from '@/lib/api';
import { filterIncidents, STATUSES } from '@/lib/filter';
import { IncidentTable, TrackLegend, Unavailable } from '../ui';

export const metadata: Metadata = { title: 'Incidents' };

const LABEL = { all: 'All', open: 'Open', mitigated: 'Mitigated', recovered: 'Recovered' } as const;

export default async function Incidents({ searchParams }: { searchParams: Promise<{ status?: string | string[]; q?: string | string[] }> }) {
  const params = await searchParams;
  const incidents = await settle(listIncidents(100));
  const { items, status, q } = filterIncidents(incidents.ok ? incidents.value : [], params);
  return (
    <>
      <div className="page-head">
        <div><h1>Incidents</h1><p>Rebuilt by Bitácora from the webhooks each product sent.</p></div>
      </div>
      <div className="toolbar">
        <nav className="tabs" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <Link key={s} href={{ pathname: '/incidents', query: { ...(s === 'all' ? {} : { status: s }), ...(q ? { q } : {}) } }} aria-current={s === status ? 'true' : undefined}>{LABEL[s]}</Link>
          ))}
        </nav>
        <form className="search" role="search">
          {status !== 'all' && <input type="hidden" name="status" value={status} />}
          <input key={q} type="search" name="q" defaultValue={q} placeholder="Pipeline, summary or ID" aria-label="Search incidents" />
          <button type="submit" className="button">Search</button>
        </form>
      </div>
      <section className="panel">
        <div className="panel-head"><span className="muted small">{items.length} shown</span><TrackLegend /></div>
        {incidents.ok ? <IncidentTable incidents={items} filtered={status !== 'all' || q !== ''} /> : <Unavailable error={incidents.error} />}
      </section>
    </>
  );
}
