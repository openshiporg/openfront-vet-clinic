import { q, practiceTimeZone } from '../../lib/server';
import { when, title, label } from '../../lib/format';
import { Page, Row, Empty, Status, Meta, Section, Tabs } from '../../components/ui';
import { ActionButton } from '../../components/ActionButton';

type E = { id: string; ref: string; kind: string; status: string; reason: string; startedAt: string; signedAt: string | null; patient: { id: string; name: string; species: { name: string } | null } | null; attendingDvm: { displayName: string } | null; location: { name: string } | null };

const VIEWS = {
  open: { label: 'Open', where: { status: { in: ['open', 'in_progress'] } } },
  unsigned: { label: 'Waiting for signature', where: { status: { equals: 'pending_signature' } } },
  signed: { label: 'Signed', where: { status: { equals: 'signed' } } },
  all: { label: 'All', where: {} },
} as const;

/**
 * Medical records by state (BUILD-PLAN P2). Unsigned records raise a task for the attending vet
 * after 24 hours and go to the medical director after 72, when staff press Refresh.
 */
export default async function EncountersPage({ searchParams }: { searchParams?: Promise<{ view?: string; location?: string }> }) {
  const sp = (await searchParams) ?? {};
  const view = (sp.view && sp.view in VIEWS ? sp.view : 'open') as keyof typeof VIEWS;
  const [data, tz] = await Promise.all([
    q<{ encounters: E[]; open: number; unsigned: number }>(`
      query L($where: EncounterWhereInput!) {
        encounters(where: $where, orderBy: { startedAt: desc }, take: 100) { id ref kind status reason startedAt signedAt patient { id name species { name } } attendingDvm { displayName } location { name } }
        open: encountersCount(where: { status: { in: ["open", "in_progress"] } })
        unsigned: encountersCount(where: { status: { equals: "pending_signature" } })
      }`, { where: VIEWS[view].where }),
    practiceTimeZone(),
  ]);
  const items = (Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map(k => ({ key: k, label: VIEWS[k].label, href: `/dashboard/platform/encounters?view=${k}`, count: k === 'open' ? data.open : k === 'unsigned' ? data.unsigned : undefined }));
  return (
    <Page title="Encounters">
      <div><ActionButton op="refreshClinicalClocks" vars={{}} paths={['/dashboard/platform/encounters']}>Refresh due and overdue</ActionButton></div>
      <Tabs items={items} active={view} />
      <Section title={VIEWS[view].label}>
        {data.encounters.length ? data.encounters.map(e => (
          <Row key={e.id} href={`/dashboard/platform/encounters/${e.id}`}>
            <div className="min-w-0 flex-1">
              <span className="font-mono text-xs">{e.ref}</span> <span className="font-medium">{e.patient?.name}</span> <span className="text-muted-foreground">{e.patient?.species?.name}</span>
              <Meta>{title(e.kind)}{e.reason ? ` · ${e.reason}` : ''} · {e.attendingDvm?.displayName ?? 'no attending vet'} · {e.location?.name} · {when(e.startedAt, tz)}</Meta>
            </div>
            <Status value={e.status} />
          </Row>
        )) : <Empty>No {label(VIEWS[view].label)} records.</Empty>}
      </Section>
      <Section title="Start a visit record">
        <form className="flex w-full min-w-0 flex-wrap items-end gap-2" action="/dashboard/platform/patients">
          <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">Find the patient
            <input name="q" placeholder="Name, P-ref or microchip" className="h-11 min-w-0 rounded-md border bg-background px-2 text-sm text-foreground sm:h-8 sm:w-64" />
          </label>
          <button className="h-11 shrink-0 rounded-md border px-3 text-sm sm:h-8">Search</button>
        </form>
        <Meta>Open the patient’s chart and press Start visit record. The record is tied to their appointment.</Meta>
      </Section>
    </Page>
  );
}
