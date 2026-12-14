import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  flightOpsService,
  flightPassengerService,
  type FlightAction,
  type FlightBoardRow,
} from '@/services'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useCan } from '@/stores/auth-store'
import { airportTime, useAirportZones } from '@/lib/airport-zones'
import { FLIGHT_STATUS } from '@/constants/status'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { AirportTime } from '@/components/airport-time'
import { CheckList } from '@/components/check-list'
import { SimpleSelect } from '@/components/simple-select'
import { StatusChip } from '@/components/status-chip'
import { pageConfig } from './config'

const DELAY_REASONS = [
  '11 Late check-in',
  '15 Boarding',
  '41 Aircraft defect',
  '71 Weather',
  '81 ATC restriction',
  '93 Aircraft rotation',
].map((r) => ({ label: r, value: r }))

/** "2026-09-29T08:00:00Z" → value for <input type=datetime-local> (local time) */
function toLocalInput(iso: string | null | undefined) {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}
const fromLocalInput = (value: string) =>
  value ? new Date(value).toISOString() : null

/** When online check-in is open for this flight (the times of the minutes being typed, at the departure airport) */
function OciWindow({
  flight,
  opens,
  closes,
}: {
  flight: FlightBoardRow
  opens: string
  closes: string
}) {
  const zones = useAirportZones()
  const departure = new Date(
    flight.ops.estimated_departure_at ?? flight.scheduled_departure_at
  ).getTime()
  const at = (minutes: number) => new Date(departure - minutes * 60_000)
  const opensAt = opens === '' ? null : at(Number(opens))
  const closesAt = at(Number(closes || 0))
  const show = (d: Date) =>
    airportTime(d.toISOString(), flight.origin.iata_code, 'MM/DD HH:mm', zones)

  // the moment the dialog opened: good enough for open / not yet / closed
  const [now] = useState(() => Date.now())
  const state = !flight.ops.online_checkin_enabled
    ? { text: 'унтраалттай', cls: 'text-muted-foreground' }
    : !['scheduled', 'checkin_open'].includes(flight.status)
      ? { text: 'нислэгийн төлөвөөр хаалттай', cls: 'text-muted-foreground' }
      : opensAt && now < opensAt.getTime()
        ? { text: 'хараахан нээгдээгүй', cls: 'text-amber-600' }
        : now >= closesAt.getTime()
          ? { text: 'хаагдсан', cls: 'text-muted-foreground' }
          : { text: 'одоо нээлттэй', cls: 'text-emerald-600' }

  return (
    <p className='text-xs'>
      {opensAt
        ? `${show(opensAt)} – ${show(closesAt)}`
        : `${show(closesAt)} хүртэл`}{' '}
      хооронд нээлттэй ({flight.origin.iata_code} цагаар) ·{' '}
      <span className={state.cls}>{state.text}</span>
    </p>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className='fm-inset space-y-3 p-4'>
      <p className='fm-label'>{title}</p>
      {children}
    </section>
  )
}

export function ManageDialog({
  flightId,
  onClose,
}: {
  flightId: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const { data: flight } = useQuery({
    queryKey: [pageConfig.queryKey, 'detail', flightId],
    queryFn: async () => (await flightOpsService.getById(flightId)).body,
  })
  const { data: candidates = [] } = useQuery({
    queryKey: ['admin-gate-agent-candidates', flightId],
    queryFn: async () =>
      (await flightOpsService.gateAgentCandidates(flightId)).body ?? [],
  })

  const done = (res: { message: string }) => {
    toast.success(res.message)
    queryClient.invalidateQueries({ queryKey: [pageConfig.queryKey] })
  }
  const onError = (error: Error) => toast.error(error.message)

  const update = useMutation({
    mutationFn: (patch: Parameters<typeof flightOpsService.update>[1]) =>
      flightOpsService.update(flightId, patch),
    onSuccess: done,
    onError,
  })
  const action = useMutation({
    mutationFn: (vars: {
      action: FlightAction
      data?: Parameters<typeof flightOpsService.action>[2]
    }) => flightOpsService.action(flightId, vars.action, vars.data),
    onSuccess: done,
    onError,
  })

  if (!flight) return null
  return (
    <ManageForm
      flight={flight}
      candidates={candidates}
      update={update}
      action={action}
      onClose={onClose}
    />
  )
}

function ManageForm({
  flight,
  candidates,
  update,
  action,
  onClose,
}: {
  flight: FlightBoardRow
  candidates: { id: number; name: string }[]
  update: ReturnType<
    typeof useMutation<
      Awaited<ReturnType<typeof flightOpsService.update>>,
      Error,
      Parameters<typeof flightOpsService.update>[1]
    >
  >
  action: ReturnType<
    typeof useMutation<
      Awaited<ReturnType<typeof flightOpsService.action>>,
      Error,
      {
        action: FlightAction
        data?: Parameters<typeof flightOpsService.action>[2]
      }
    >
  >
  onClose: () => void
}) {
  const [gate, setGate] = useState(flight.gate ?? '')
  // close check-in / gate / depart: OCC; cancel and reopen: their own permissions
  const can = useCan()
  const canClose = can('flight_manager.close')
  const canCancel = can('flight_manager.cancel')
  const canReopen = can('flight_manager.reopen')
  const closeHint = canClose
    ? undefined
    : 'Only OCC can close check-in, the gate or the flight'
  const cancelHint = canCancel
    ? undefined
    : 'You do not have permission to cancel a flight'
  const reopenable = ['checkin_closed', 'gate_closed', 'cancelled'].includes(
    flight.status
  )
  // a closed flight only moves on (close gate, depart) or is reopened: everything else is read-only
  const closed = reopenable || flight.status === 'departed'
  const [agents, setAgents] = useState(
    flight.ops.gate_agents.map((a) => String(a.id))
  )
  const [obt, setObt] = useState(
    toLocalInput(flight.ops.off_block_at ?? flight.scheduled_departure_at)
  )
  const [tt, setTt] = useState(toLocalInput(flight.ops.takeoff_at))
  const [et, setEt] = useState(
    toLocalInput(flight.ops.estimated_arrival_at ?? flight.scheduled_arrival_at)
  )
  const [delay, setDelay] = useState(flight.ops.delay_reason ?? '')
  // online check-in window, minutes before departure ('' opens: open until it closes)
  const saved = {
    opens: flight.online_checkin.opens_minutes
      ? String(flight.online_checkin.opens_minutes)
      : '',
    closes: String(flight.online_checkin.closes_minutes ?? 0),
  }
  const [opens, setOpens] = useState(saved.opens)
  const [closes, setCloses] = useState(saved.closes)
  const windowChanged = opens !== saved.opens || closes !== saved.closes
  const [cancelReason, setCancelReason] = useState('')
  // check-in opened by mistake: the flight goes back to scheduled (the API refuses once anyone is checked in)
  const revertable = ['checkin_open', 'checkin_closed', 'gate_closed'].includes(
    flight.status
  )
  const [reverting, setReverting] = useState(false)
  const busy = update.isPending || action.isPending

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-3'>
            <span className='text-brand font-mono'>{flight.flight_number}</span>
            {flight.origin.iata_code} → {flight.destination.iata_code}
            <StatusChip value={flight.status} map={FLIGHT_STATUS} size='md' />
          </DialogTitle>
          <DialogDescription>
            SCH:{' '}
            <AirportTime
              at={flight.scheduled_departure_at}
              airport={flight.origin.iata_code}
              className='text-sm'
            />{' '}
            {flight.origin.iata_code} · {flight.aircraft?.registration} · CKI{' '}
            {flight.pax.checked_in}/{flight.pax.booked}
          </DialogDescription>
        </DialogHeader>

        <div className='grid grid-cols-2 gap-3'>
          <Section title='Gate'>
            <fieldset
              disabled={closed}
              className='grid gap-3 disabled:opacity-60'
            >
              <div className='grid gap-1.5'>
                <Label>Gate number</Label>
                <Input
                  value={gate}
                  onChange={(e) => setGate(e.target.value)}
                  placeholder='Enter gate number'
                />
              </div>
              <Button
                size='sm'
                disabled={busy}
                onClick={() => update.mutate({ gate })}
              >
                Update
              </Button>
            </fieldset>
          </Section>

          <Section title='Gate users & online check-in'>
            <fieldset
              disabled={closed}
              className='grid gap-3 disabled:opacity-60'
            >
              <CheckList
                options={candidates.map((c) => ({
                  label: c.name,
                  value: String(c.id),
                }))}
                value={agents}
                onChange={setAgents}
                className='max-h-32 overflow-y-auto'
              />
              <Button
                size='sm'
                variant='outline'
                disabled={busy}
                onClick={() =>
                  update.mutate({
                    gate_agents: candidates.filter((c) =>
                      agents.includes(String(c.id))
                    ),
                  })
                }
              >
                Save gate users
              </Button>

              <div className='mt-1 flex items-center justify-between border-t pt-3'>
                <Label>Online check-in (OCI)</Label>
                <Switch
                  checked={flight.ops.online_checkin_enabled}
                  onCheckedChange={(on) =>
                    update.mutate({ online_checkin_enabled: on })
                  }
                  disabled={busy || closed}
                />
              </div>
              <OciWindow flight={flight} opens={opens} closes={closes} />
              <div className='grid grid-cols-2 gap-2'>
                <div className='grid gap-1'>
                  <Label className='text-xs'>Нээгдэх (STD-ээс өмнө, мин)</Label>
                  <Input
                    type='number'
                    min={0}
                    value={opens}
                    placeholder='Хязгааргүй'
                    onChange={(e) => setOpens(e.target.value)}
                  />
                </div>
                <div className='grid gap-1'>
                  <Label className='text-xs'>Хаагдах (STD-ээс өмнө, мин)</Label>
                  <Input
                    type='number'
                    min={0}
                    value={closes}
                    onChange={(e) => setCloses(e.target.value)}
                  />
                </div>
              </div>
              <Button
                size='sm'
                variant='outline'
                disabled={busy || !windowChanged}
                onClick={() =>
                  update.mutate({
                    online_checkin: {
                      enabled: flight.ops.online_checkin_enabled,
                      opens_minutes: opens === '' ? null : Number(opens),
                      closes_minutes: closes === '' ? null : Number(closes),
                    },
                  })
                }
              >
                Save OCI time
              </Button>
            </fieldset>
          </Section>

          <Section title='Check-in & gate'>
            <div className='flex flex-wrap gap-2'>
              <Button
                size='sm'
                disabled={busy || flight.status !== 'scheduled'}
                onClick={() => action.mutate({ action: 'open_checkin' })}
              >
                Open check-in
              </Button>
              <Button
                size='sm'
                variant='outline'
                disabled={busy || !canClose || flight.status !== 'checkin_open'}
                title={closeHint}
                onClick={() => action.mutate({ action: 'close_checkin' })}
              >
                Close check-in
              </Button>
              <Button
                size='sm'
                variant='outline'
                disabled={
                  busy ||
                  !canClose ||
                  !['checkin_open', 'checkin_closed'].includes(flight.status)
                }
                title={closeHint}
                onClick={() => action.mutate({ action: 'close_gate' })}
              >
                Close gate
              </Button>
              <Button
                size='sm'
                variant='secondary'
                disabled={busy}
                onClick={() =>
                  flightPassengerService
                    .downloadApis(flight)
                    .catch((error: Error) => toast.error(error.message))
                }
              >
                Download APIS
              </Button>
            </div>
            {closeHint && (
              <p className='text-muted-foreground text-xs'>{closeHint}</p>
            )}
            {revertable && canReopen && (
              <div className='flex flex-wrap items-center gap-2 border-t pt-3'>
                <Button
                  size='sm'
                  variant='outline'
                  disabled={busy}
                  className='border-amber-500/50 text-amber-700 dark:text-amber-300'
                  onClick={() => setReverting(true)}
                >
                  Back to scheduled
                </Button>
                <p className='text-muted-foreground text-xs'>
                  Check-in opened by mistake — only while nobody is checked in
                  and no bag was taken.
                </p>
              </div>
            )}
            <ConfirmDialog
              open={reverting}
              onOpenChange={setReverting}
              title={`Back to scheduled: ${flight.flight_number}?`}
              desc='The flight returns to “Scheduled”, as before check-in was opened. Agencies can add passengers again; the counter opens check-in later as usual.'
              confirmText='Yes, back to scheduled'
              isLoading={action.isPending}
              handleConfirm={() =>
                action.mutate(
                  { action: 'back_to_scheduled' },
                  { onSettled: () => setReverting(false) }
                )
              }
            />
          </Section>

          <Section title={closed ? 'Reopen flight' : 'Cancel flight'}>
            {closed ? (
              <>
                {reopenable && canReopen && (
                  <Button
                    size='sm'
                    variant='outline'
                    disabled={busy}
                    title={
                      flight.status === 'cancelled'
                        ? 'Back to scheduled'
                        : 'Opens check-in again'
                    }
                    onClick={() => action.mutate({ action: 'reopen' })}
                  >
                    Flight Reopen
                  </Button>
                )}
                {reopenable && !canReopen && (
                  <p className='text-muted-foreground text-xs'>
                    You do not have permission to reopen a flight
                  </p>
                )}
                {flight.status === 'departed' && (
                  <p className='text-muted-foreground text-xs'>
                    A departed flight cannot be reopened
                  </p>
                )}
              </>
            ) : (
              <>
                <Textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder='Reason (required)'
                  rows={2}
                />
                <Button
                  size='sm'
                  variant='destructive'
                  disabled={busy || !canCancel || !cancelReason.trim()}
                  title={cancelHint}
                  onClick={() =>
                    action.mutate({
                      action: 'cancel',
                      data: { reason: cancelReason },
                    })
                  }
                >
                  Cancel flight
                </Button>
                {cancelHint && (
                  <p className='text-muted-foreground text-xs'>{cancelHint}</p>
                )}
              </>
            )}
          </Section>

          <div className='col-span-2'>
            <Section title='Close flight and time'>
              <fieldset
                disabled={flight.status !== 'gate_closed'}
                className='grid gap-3 disabled:opacity-60'
              >
                <div className='grid grid-cols-3 gap-3'>
                  <div className='grid gap-1.5'>
                    <Label>Off-block time (OBT)</Label>
                    <Input
                      type='datetime-local'
                      value={obt}
                      onChange={(e) => setObt(e.target.value)}
                    />
                  </div>
                  <div className='grid gap-1.5'>
                    <Label>Takeoff time (TT)</Label>
                    <Input
                      type='datetime-local'
                      value={tt}
                      onChange={(e) => setTt(e.target.value)}
                    />
                  </div>
                  <div className='grid gap-1.5'>
                    <Label>Estimated arrival (ET)</Label>
                    <Input
                      type='datetime-local'
                      value={et}
                      onChange={(e) => setEt(e.target.value)}
                    />
                  </div>
                </div>
                <div className='grid gap-1.5'>
                  <Label>Reason for delay</Label>
                  <SimpleSelect
                    value={delay || undefined}
                    onValueChange={setDelay}
                    items={DELAY_REASONS}
                    placeholder='Please select reason'
                    className='w-full'
                  />
                </div>
              </fieldset>
              <Button
                disabled={busy || !canClose || flight.status !== 'gate_closed'}
                title={closeHint}
                onClick={() =>
                  action.mutate({
                    action: 'depart',
                    data: {
                      off_block_at: fromLocalInput(obt) ?? undefined,
                      takeoff_at: fromLocalInput(tt) ?? undefined,
                      estimated_arrival_at: fromLocalInput(et) ?? undefined,
                      reason: delay || undefined,
                    },
                  })
                }
              >
                {action.isPending && (
                  <Loader2 className='size-4 animate-spin' />
                )}
                Close flight (departed)
              </Button>
              {closeHint && (
                <p className='text-muted-foreground text-xs'>{closeHint}</p>
              )}
            </Section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
