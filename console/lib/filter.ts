import type { LedgerIncident } from './api';

export const STATUSES = ['all', 'open', 'mitigated', 'recovered'] as const;
type Param = string | string[] | undefined;
const one = (v: Param) => (Array.isArray(v) ? v[0] : v) ?? '';

/** Filters by the page's query string, which anyone can type: unknown statuses mean "all". */
export function filterIncidents(incidents: LedgerIncident[], params: { status?: Param; q?: Param }) {
  const status = STATUSES.find((s) => s === one(params.status)) ?? 'all';
  const q = one(params.q).trim().slice(0, 100);
  const needle = q.toLowerCase();
  const items = incidents.filter((i) =>
    (status === 'all' || i.status === status) &&
    (!needle || [i.incidentId, i.summary, i.pipelineName, i.detector, ...(i.flags ?? [])].some((v) => v?.toLowerCase().includes(needle))));
  return { items, status, q };
}
