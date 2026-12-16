'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { runCommand } from '../../actions/commands';
import { searchSlots, type Slot } from '../../actions/booking';
import { pillClass } from '../../components/ActionButton';

/**
 * Move a booked visit to another time: pick a day, pick an open time. The old time is released and the
 * new one taken in one step (`rescheduleAppointment`), so the client is never left without a visit.
 */
export function MoveAppointment({ appointmentId, version, locationId, typeId, defaultDate, timeZone }: { appointmentId: string; version: number; locationId: string; typeId: string; defaultDate: string; timeZone: string }) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [open, setOpen] = React.useState(false);
  const [from, setFrom] = React.useState(defaultDate);
  const [slots, setSlots] = React.useState<Slot[] | null>(null);
  const [error, setError] = React.useState('');
  const key = React.useRef<{ key: string; token: string } | null>(null);
  const fmt = (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

  if (!open) return <button type="button" className={cn(pillClass, 'h-7 border px-2 text-xs')} onClick={() => setOpen(true)}>Move</button>;
  return (
    <div className="w-full space-y-2 rounded-md border p-2 text-xs">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-muted-foreground">Move to, from
          <input type="date" className="h-7 rounded-md border bg-background px-2" disabled={pending} value={from} onChange={e => { setFrom(e.target.value); setSlots(null); setError(''); }} />
        </label>
        <button type="button" className={cn(pillClass, 'h-7 border px-2 text-xs')} disabled={pending} onClick={() => start(async () => {
          setError(''); setSlots(null);
          const r = await searchSlots(locationId, typeId, from).catch(() => null);
          if (!r) setError('Could not load times. Try again.');
          else if (!r.ok) setError(r.error);
          else setSlots(r.slots);
        })}>Find times</button>
        <button type="button" disabled={pending} className="underline" onClick={() => { setOpen(false); setSlots(null); setError(''); }}>close</button>
      </div>
      {slots ? (slots.length ? (
        <div className="flex flex-wrap gap-1.5">
          {slots.map(s => (
            <button key={s.slotToken} type="button" disabled={pending} className={cn(pillClass, 'h-auto flex-col items-start border px-2 py-1 text-left text-xs')} onClick={() => {
              if (key.current?.token !== s.slotToken) key.current = { key: `rescheduleAppointment:${crypto.randomUUID()}`, token: s.slotToken };
              const idempotencyKey = key.current.key;
              start(async () => {
                setError('');
                const r = await runCommand('rescheduleAppointment', { appointmentId, slotToken: s.slotToken, expectedVersion: version }, idempotencyKey, ['/dashboard/platform/schedule', '/dashboard/platform/today']);
                if (!r.ok) { setError(r.error); return; }
                key.current = null; setOpen(false); setSlots(null); router.refresh();
              });
            }}>
              <span>{fmt(s.startsAt)}</span><span className="text-muted-foreground">{s.providerName}</span>
            </button>
          ))}
        </div>
      ) : <p className="text-muted-foreground">No open times in the 7 days from that date.</p>) : null}
      {error ? <p role="alert" className="text-red-600">{error}</p> : null}
    </div>
  );
}
