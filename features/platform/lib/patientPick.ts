import { q } from './server'

/**
 * The patients (and client people) a form's picker offers. A practice has more animals than a picker can hold,
 * so every screen with a patient picker puts `FindPatient` above it and passes the search here: with no search
 * the picker holds the first PICK by name, with one it holds the matches (pet name, P-ref or owner name).
 */
export const PICK = 300

export type PickedPatient = { id: string; name: string; ref: string; species: { name: string } | null; ownerships: { client: { displayName: string } | null }[] }
export type PickedPerson = { id: string; firstName: string; lastName: string; client: { displayName: string } | null }

const FIELDS = 'id name ref species { name } ownerships(where: { effectiveTo: null, role: { equals: "primary" } }, take: 1) { client { displayName } }'
const clean = (find?: string | null) => (find ?? '').trim().slice(0, 80)

export async function pickPatients(find?: string | null): Promise<PickedPatient[]> {
  const text = clean(find)
  const run = (where: string) => q<{ patients: PickedPatient[] }>(`query Pick($find: String!) { patients(where: ${where}, orderBy: { name: asc }, take: ${PICK}) { ${FIELDS} } }`, { find: text }).then(d => d.patients)
  if (!text) return run('{ status: { equals: "active" }, name: { contains: $find } }')
  const byPet = '{ name: { contains: $find, mode: insensitive } }, { ref: { equals: $find } }'
  try {
    return await run(`{ status: { equals: "active" }, OR: [${byPet}, { ownerships: { some: { effectiveTo: null, client: { displayName: { contains: $find, mode: insensitive } } } } }] }`)
  } catch {
    // A role that cannot read client details (a groomer) searches by pet name or P-ref only.
    return run(`{ status: { equals: "active" }, OR: [${byPet}] }`)
  }
}

/** Many animals share a name, so the owner (or, for a role that cannot see owners, the P-ref) is part of the label. */
export const petOption = (p: PickedPatient) => ({ value: p.id, label: `${p.name} · ${p.ownerships[0]?.client?.displayName ?? p.ref}` })

/** The people who can sign for a household, found by the same search (their name, the household, or a pet's name). */
export async function pickPeople(find?: string | null): Promise<PickedPerson[]> {
  const text = clean(find)
  const where = text
    ? '{ OR: [{ lastName: { contains: $find, mode: insensitive } }, { firstName: { contains: $find, mode: insensitive } }, { client: { displayName: { contains: $find, mode: insensitive } } }, { client: { ownerships: { some: { effectiveTo: null, patient: { name: { contains: $find, mode: insensitive } } } } } }] }'
    : '{ lastName: { contains: $find } }'
  try {
    return (await q<{ clientPeople: PickedPerson[] }>(`query People($find: String!) { clientPeople(where: ${where}, orderBy: { lastName: asc }, take: ${PICK}) { id firstName lastName client { displayName } } }`, { find: text })).clientPeople
  } catch {
    return []
  }
}
