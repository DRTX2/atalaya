import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { recent } from '@/lib/audit';
import { requireUser } from '@/lib/auth';
import { when } from '../ui';

export const metadata: Metadata = { title: 'Audit log' };

const LABEL = { 'incident.acknowledge': 'Acknowledged incident', 'delivery.resend': 'Resent deliveries', 'flag.enable': 'Turned flag on', 'flag.disable': 'Turned flag off' };

export default async function AuditPage() {
  await connection();
  await requireUser();
  const entries = await recent();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Audit log</h1>
          <p>What people changed from this console, and who did it.</p>
        </div>
      </div>
      <section className="panel">
        {entries.length === 0 ? <p className="empty"><strong>No actions yet</strong>When an operator responds to an incident, it shows up here.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Incident</th></tr></thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={i}>
                  <td className="num">{when(e.at)}</td>
                  <td>{e.name} <span className="muted">({e.role})</span></td>
                  <td>{LABEL[e.action]}{e.detail ? <span className="muted">, {e.detail}</span> : null}</td>
                  <td className="mono">{e.target.length > 40 ? `${e.target.slice(0, 40)}…` : e.target}</td>
                  <td><Link href={`/incidents/${e.incidentId}`} className="mono">{e.incidentId.slice(0, 8)}</Link></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
