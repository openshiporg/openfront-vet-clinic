# Openfront Vet Clinic

The open-source alternative to Avimark.

Openfront Vet Clinic runs a veterinary practice on one system: clients and patients with species, breed and weight history, appointments, boarding and grooming, SOAP medical records, vaccines and reminders, treatment plans and estimates, in-house and reference lab results, inventory, prescriptions and controlled-substance logs, payments, deposits and wellness plans, end-of-life care, and public booking and client-portal APIs. AI agents work through the same records over MCP.

Built on Next.js and KeystoneJS 6 with PostgreSQL.

## What works today

- **Practice set-up (Phase 0):** locations, staff with licences and DEA registrations, roles, maker-checker approvals, a hash-chained audit log, a read audit on every client and clinical record, and federal and California policy packs that fail closed when a rule is missing.
- **Front desk (Phase 1):** clients (households), patients with alerts, weights, microchips and VCPR status, a day sheet with booking, a patient-flow whiteboard, a waitlist, a log of client messages staff write by hand, and the controlled-substance register foundation (the database refuses a negative balance and Schedule II refills).
- **AI receptionist (inbound calls only):** it plays an AI and recording disclosure, screens for emergencies (an emergency is transferred, never booked), verifies the caller before sharing anything, books routine visits and takes refill and records requests for staff. It works only through scoped MCP tools, can be switched off instantly, and is switched on only by a second approver. It never prescribes, never touches controlled substances and never makes outbound calls.
- **Medical record (Phase 2):** a visit record started from the patient's chart and tied to the appointment, vitals, SOAP sections, exam findings, diagnoses and a problem list, veterinarian signature (the signed content is hashed; later changes are addenda), treatment sheets and hospital stays.
- **Orders, pharmacy and stock (Phase 3):** drug orders with dose checks, administrations, prescriptions and refills, vaccines with certificates and reminders, inventory lots and the controlled-substance register.
- **Money (Phase 4):** a versioned fee schedule, charges captured from the visit, estimates and treatment plans, invoices, payments (cash, check, bank transfer, card typed or on a reader, a payment link the client pays from their account), refunds, credits, write-offs with approval, who owes by age, month close, what was taken each day by payment method, and insurance claim packets. Cards run through Stripe.
- **Wellness, boarding, grooming, end of life (Phase 5)** and **labs, results, records requests, staff pay (Phase 6).**
- **Client site:** services, team, new-client registration, booking, refill requests, and an account with visits and bills to pay.

## A visit from start to finish

1. The client books at `/book` (or the front desk books on **Schedule**); a first-visit request is accepted on **Schedule → Requests**.
2. On the day the front desk presses **Check in** on **Today**; the patient appears on the **Whiteboard**.
3. The vet opens the patient's chart and presses **Start visit record**, writes the record and signs it.
4. **Add this visit's charges** on the record puts the exam, doses, vaccines and dispensed medicines on the client's account.
5. The front desk presses **Start invoice** in **Billing**, posts it and takes payment, or the client pays from **My account**.
6. Moving the patient to **Ready to go home** and **Discharged** on the Whiteboard completes the appointment.

Time-based states (treatment tasks due or overdue, unsigned-record tasks, vaccine reminder status) are refreshed when staff press **Refresh due and overdue**; there is no scheduler, cron or worker, and the app sends no texts or emails. External events go only through Openfront Commerce webhooks (`features/webhooks` in the openfront repo).

## Coming from another system

Practice-management imports run behind adapters, so a practice can move over without retyping its records. ezyVet and Avimark are the first two import targets; Cornerstone follows the same adapter contract.

## Sample practice

The seed loads **Cedar Creek Animal Hospital** (Sacramento, CA) and its Elk Grove satellite: 20+ staff, 400 households and about 640 patients. Every name, phone number and address is fictional. Phones use the 916-555-01xx range. Staff emails use the practice's own domain (for example `elena.marsh@cedarcreekvet.com`) and clients use common mail providers. Messaging and telephony run on manual or recording adapters in the sample, so nothing is ever sent.

Seeded staff cannot sign in until an owner sets their password. Create the first owner at `/dashboard/init`, load the sample practice from onboarding, then set each person's password under **Users** in the dashboard (or add a new user there and give them a role).

## Running it

```bash
cp .env.example .env   # set DATABASE_URL and SESSION_SECRET
npm install
npm run dev            # builds Keystone, applies migrations, starts Next.js
```

`npm run verify` runs type checks, lint, unit and database tests (database tests need `VC_TEST_DATABASE_URL`).

## Using the GraphQL API

- A top-level list returns at most 500 rows; page through it with `take` and `skip`.
- A nested list with no `take` returns at most 50 rows. A few short ones (a patient's owners, microchips, VCPRs and insurance; a client's people; a person's contact points) return at most 10. Pass `take` (up to 500) for more.
- One request may ask for about 5,000 rows and 2,000 nested lookups in total. A request over that is refused with `QUERY_TOO_BROAD` before it runs.
- One request may sign in only once, and may check the audit chain at most twice.
- Within 15 minutes, one address gets 20 sign-in attempts in all and 5 failures per account; after that it gets "Too many sign-in attempts. Try again later." until the 15 minutes pass. Other addresses are not affected, so nobody can lock a person out from elsewhere. An account attacked from many addresses slows to one attempt per new address per 15 minutes; an address that has signed in to that account before (or redeemed a reset for it) is not slowed. A successful sign-in or a redeemed password reset resets the account's counts. The rule is in AGENTS.md.

## License

MIT. See [LICENSE](./LICENSE).
