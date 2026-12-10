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

const ACTIVE = { status: { equals: 'active' } }

export async function pickPatients(find?: string | null): Promise<PickedPatient[]> {
  const text = clean(find)
  const run = (where: Record<string, unknown>) => q<{ patients: PickedPatient[] }>(`query Pick($where: PatientWhereInput!) { patients(where: $where, orderBy: { name: asc }, take: ${PICK}) { ${FIELDS} } }`, { where }).then(d => d.patients)
  if (!text) return run(ACTIVE)
  const byPet = [{ name: { contains: text, mode: 'insensitive' } }, { ref: { equals: text } }]
  const byOwner = { ownerships: { some: { effectiveTo: null, client: { displayName: { contains: text, mode: 'insensitive' } } } } }
  try {
    return await run({ ...ACTIVE, OR: [...byPet, byOwner] })
  } catch {
    // A role that cannot read client details (a groomer) searches by pet name or P-ref only.
    return run({ ...ACTIVE, OR: byPet })
  }
}

/** Many animals share a name, so the owner (or, for a role that cannot see owners, the P-ref) is part of the label. */
export const petOption = (p: PickedPatient) => ({ value: p.id, label: `${p.name} · ${p.ownerships[0]?.client?.displayName ?? p.ref}` })

/** The people who can sign for a household, found by the same search (their name, the household, or a pet's name). */
export async function pickPeople(find?: string | null): Promise<PickedPerson[]> {
  const text = clean(find)
  const has = { contains: text, mode: 'insensitive' }
  const where = text ? { OR: [{ lastName: has }, { firstName: has }, { client: { displayName: has } }, { client: { ownerships: { some: { effectiveTo: null, patient: { name: has } } } } }] } : {}
  try {
    return (await q<{ clientPeople: PickedPerson[] }>(`query People($where: ClientPersonWhereInput!) { clientPeople(where: $where, orderBy: { lastName: asc }, take: ${PICK}) { id firstName lastName client { displayName } } }`, { where })).clientPeople
  } catch {
    return []
  }
}
