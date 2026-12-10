# Agent notes

Sign-in limit (`features/keystone/security/signInLimit.ts`, every path: API, dashboard form, OAuth forms): per address 20 attempts/15 min; per account+address 5 failures/15 min (only that address is refused); per account from never-signed-in addresses, after 10 attempts/15 min each further new address gets 1 attempt per 15 min (a delay, never a block: a first attempt always runs).
An address that signed in to the account in the last 90 days or redeemed a reset for it skips the address and account counts, a device still signed in is never refused, a success or reset clears the account; unknown emails add no per-email rows and expired rows are swept on each attempt (no timer).

NEVER build outbox/texting/email notification machinery or cron/worker services. External events = Openfront Commerce webhooks (features/webhooks) only. Time-based states are computed on read, on page load, or by a staff button (`refreshClinicalClocks`); no timers.

## Where things live

- Data model: `features/keystone/models/*` (one file per area: `schedule.ts`, `record.ts`, `billing.ts`, ...). Lists are read-only through the generated API (`listAccess.ts`: `governed`); every write is a command.
- Commands: `features/keystone/mutations/*` (`schedule.ts` booking and check-in, `record.ts` visit record, `billing.ts` charges, invoices, payments). Each is `gated(permissions) → command(idempotencyKey) → transition(from, to, expectedVersion)` and writes the audit row in the same transaction. Register a new one in `mutations/index.ts`.
- Staff screens: `features/platform/<area>/screens/*Page.tsx` (server components reading with `q()`), routed from `app/dashboard/(admin)/platform/<area>/page.tsx`. A button is `ActionButton` or `CommandForm`; the command must be listed in `features/platform/actions/commands.ts` (`OPS`) and, for a form, have a builder in `components/CommandForm.tsx`.
- Client site: `features/storefront/{screens,server,actions.ts}`. Payments: `features/integrations/payment` (Stripe adapter).
- Permissions are role flags (`features/keystone/access.ts`); screens ask `myPermissions()` to hide buttons, commands check again.
- A picker must never be the only way to reach a record: lists are capped (a nested list at 50, a page at 500, pickers at 300), so give a search: put `components/FindPatient` above the picker and fill it with `pickPatients(find)` from `lib/patientPick.ts` (Billing, Boarding, Grooming, Wellness, Prescriptions, Results, Vaccines, End of life all do), or start from the record's own page as `openEncounter` does on the patient chart.
- Run: `npm run dev`. Check: `npm run verify`. Schema change: `npm run migrate:gen` against the scratch database, commit the migration; `npm run build` applies migrations on deploy. Database tests need `VC_TEST_DATABASE_URL` (a `?schema=vitest` URL); over a slow link their hooks time out, so run them near the database.
