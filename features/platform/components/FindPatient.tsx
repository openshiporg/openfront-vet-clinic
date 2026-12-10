import { PICK } from '../lib/patientPick';

/** The search above a patient picker (see lib/patientPick). `keep` carries the page's other query values, such as the tab. */
export function FindPatient({ path, keep = {}, find, shown }: { path: string; keep?: Record<string, string | undefined>; find: string; shown: number }) {
  return (
    <form className="mb-3 flex w-full min-w-0 flex-wrap items-end gap-2" action={path}>
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">Find a patient
        <input name="pet" defaultValue={find} placeholder="Pet name, P-ref or owner" className="h-11 min-w-0 rounded-md border bg-background px-2 text-sm text-foreground sm:h-8 sm:w-64" />
      </label>
      <button className="h-11 shrink-0 rounded-md border px-3 text-sm sm:h-8">Search</button>
      <span className="pb-1 text-xs text-muted-foreground">{find ? (shown ? `${shown} ${shown === 1 ? 'patient matches' : 'patients match'} “${find}”` : `No active patient matches “${find}”`) : shown >= PICK ? `The list below holds the first ${PICK} patients by name. Search to find anyone else.` : ''}</span>
    </form>
  );
}
