import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  quotaAgencyOptions,
  allocationBoardService,
  charterFlightOptions,
  type AllocationMode,
  type DistributeRow,
  type FlightQuota,
} from '@/services'
import { Loader2, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { airportTime, originOf } from '@/lib/airport-zones'
import { cn } from '@/lib/utils'
import { useOptions } from '@/hooks/use-options'
import { BaseDialog } from '@/components/ui/base-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { INACTIVE_ROW } from '@/components/inactive-agency-badge'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { SimpleSelect } from '@/components/simple-select'
import { BOARD_QUERY_KEY } from './flight-board'

type Row = {
  key: string
  allocation_id?: number
  agency_id: string
  mode: AllocationMode
  /** fixed: seats per cabin */
  cabins: Record<string, number | ''>
  /** pool: limit, '' = none */
  limit: number | ''
  /** prices from the fare settings (published fares) instead of fare buckets */
  published: boolean
  /** unsold fixed seats already given back at the names deadline */
  released: number | null
  /** the airline made the agency inactive: its seats can be lowered, not raised */
  inactive?: boolean
}

const MODES = [
  { label: 'Fixed', value: 'fixed' },
  { label: 'Pool', value: 'pool' },
]

const addDays = (iso: string, days: number) => {
  const d = new Date(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
const dayBefore = (iso: string) => addDays(iso, -1)

const rowsOf = (q: FlightQuota): Row[] =>
  q.allocations.map((a) => ({
    key: String(a.allocation_id),
    allocation_id: a.allocation_id,
    agency_id: String(a.agency.id),
    mode: a.mode,
    cabins: Object.fromEntries(
      q.cabins.map((c) => [c.cabin_class, a.cabins[c.cabin_class] ?? ''])
    ),
    limit: a.mode === 'pool' && a.seats ? a.seats : '',
    published: a.uses_published_fares,
    released: a.released_seats,
    inactive: a.agency_active === false,
  }))

const fixedSeats = (r: Row) =>
  Object.values(r.cabins).reduce<number>((s, n) => s + Number(n || 0), 0)

/**
 * Hand out one flight's quota: every agency as a row (fixed seats per cabin, or pool with an optional limit),
 * with what stays free per cabin as you type. Saved in one request (POST …/allocations/distribute).
 */
export function DistributeDialog({
  flightId: initialFlightId,
  onClose,
}: {
  /** empty: choose the flight in the dialog */
  flightId?: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [flightId, setFlightId] = useState(initialFlightId)
  const flights = useOptions('flights-charter', charterFlightOptions)
  const agencies = useOptions('quota-agencies', quotaAgencyOptions)

  const { data: quota, isLoading } = useQuery({
    queryKey: ['allocation-overview', flightId],
    queryFn: async () =>
      (await allocationBoardService.overview(flightId!)).body,
    enabled: !!flightId,
  })

  // edits start from the flight's allocations once they are loaded
  const [edited, setEdited] = useState<{
    flightId?: number
    rows: Row[]
    remove: number[]
  } | null>(null)
  const current = edited && edited.flightId === flightId ? edited : null
  const rows = useMemo(
    () => current?.rows ?? (quota ? rowsOf(quota) : []),
    [current, quota]
  )
  const remove = current?.remove ?? []
  const setRows = (next: Row[], nextRemove = remove) =>
    setEdited({ flightId, rows: next, remove: nextRemove })
  const update = (key: string, patch: Partial<Row>) =>
    setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  const [deadline, setDeadline] = useState('')
  const [deadlineHours, setDeadlineHours] = useState<number | '' | null>(null)
  const [confirmAll, setConfirmAll] = useState(false)
  // the same rows on every flight of the flight's series between two dates
  const [series, setSeries] = useState<{
    on: boolean
    from: string
    to: string
    daysBefore: number | ''
    hours: number | ''
  }>({ on: false, from: '', to: '', daysBefore: 1, hours: 0 })
  const seriesId = quota?.flight.flight_series_id ?? null
  const seriesFrom =
    series.from ||
    (quota
      ? airportTime(
          quota.flight.scheduled_departure_at,
          originOf(quota.flight.route),
          'YYYY-MM-DD'
        )
      : '')
  const seriesTo =
    series.to || (quota ? addDays(quota.flight.scheduled_departure_at, 30) : '')
  const toSeries = series.on && !!seriesId
  // the deadline the agencies have now (the first one), else the day before departure
  const currentDeadline = quota?.allocations[0]?.deadline
  const currentHours = quota?.allocations[0]?.deadline_hours ?? 0
  const defaultDeadline = quota
    ? (currentDeadline ?? dayBefore(quota.flight.scheduled_departure_at))
    : ''
  const deadlineValue = deadline || defaultDeadline
  const hoursValue = deadlineHours ?? currentHours
  const departureDay = quota
    ? airportTime(
        quota.flight.scheduled_departure_at,
        originOf(quota.flight.route),
        'YYYY-MM-DD'
      )
    : ''
  const sameDay = !!departureDay && deadlineValue === departureDay
  const hoursToSend = sameDay ? Number(hoursValue || 0) : 0
  // existing agencies whose deadline would change
  const deadlineChanges = (quota?.allocations ?? []).filter(
    (a) =>
      !remove.includes(a.allocation_id) &&
      (a.deadline !== deadlineValue ||
        (sameDay && (a.deadline_hours ?? 0) !== hoursToSend))
  )
  const releasedBack = deadlineChanges.reduce(
    (s, a) => s + (a.released_seats ?? 0),
    0
  )

  // per cabin: free now + what the current fixed allocations give back − what the rows take
  const cabinsAfter = useMemo(() => {
    if (!quota) return []
    return quota.cabins.map((c) => {
      const before = quota.allocations
        .filter((a) => a.mode === 'fixed')
        .reduce((s, a) => s + (a.cabins[c.cabin_class] ?? 0), 0)
      const after = rows
        .filter((r) => r.mode === 'fixed')
        .reduce((s, r) => s + Number(r.cabins[c.cabin_class] || 0), 0)
      return { ...c, given: after, free: c.free + before - after }
    })
  }, [quota, rows])
  const over = cabinsAfter.filter((c) => c.free < 0)
  const capacity = quota?.capacity ?? 0
  const freeAfter = quota
    ? quota.free +
      quota.fixed_seats -
      rows
        .filter((r) => r.mode === 'fixed')
        .reduce((s, r) => s + fixedSeats(r), 0)
    : 0
  const givenPercent = capacity
    ? Math.round((100 * (capacity - freeAfter)) / capacity)
    : 0

  const usedAgencies = new Set(rows.map((r) => r.agency_id))
  const incomplete = rows.some(
    (r) =>
      !r.agency_id ||
      // a released allocation may be at 0 seats: moving its deadline later gives them back
      (r.mode === 'fixed' &&
        fixedSeats(r) < 1 &&
        !(r.allocation_id && r.released))
  )

  const payloadRows = () =>
    rows.map((r): DistributeRow => ({
      allocation_id: r.allocation_id,
      agency_id: Number(r.agency_id),
      mode: r.mode,
      seats: r.mode === 'pool' ? Number(r.limit || 0) : fixedSeats(r),
      cabins:
        r.mode === 'pool'
          ? undefined
          : Object.fromEntries(
              Object.entries(r.cabins)
                .map(([c, n]) => [c, Number(n || 0)])
                .filter(([, n]) => Number(n) > 0)
            ),
      uses_published_fares: r.published,
    }))

  const save = useMutation({
    mutationFn: async (applyAll: boolean) => {
      if (!toSeries) {
        const res = await allocationBoardService.distribute(
          flightId!,
          payloadRows(),
          remove,
          deadlineValue,
          hoursToSend,
          applyAll
        )
        return { message: res.message, failed: [] as string[] }
      }
      const res = await allocationBoardService.distributeSeries(seriesId!, {
        date_from: seriesFrom,
        date_to: seriesTo,
        deadline_days_before: Number(series.daysBefore || 0),
        deadline_hours:
          Number(series.daysBefore || 0) === 0 ? Number(series.hours || 0) : 0,
        // an inactive agency is left as it is on the other flights
        rows: payloadRows()
          .filter((_, i) => !rows[i].inactive)
          .map(({ allocation_id: _id, ...row }) => row),
      })
      return {
        message: res.message,
        failed: res.body.failed.map(
          (f) => `${f.flight_number} ${f.date}: ${f.message}`
        ),
      }
    },
    onSuccess: (res) => {
      toast.success(res.message)
      if (res.failed.length)
        toast.warning(`Skipped: ${res.failed.slice(0, 3).join(' · ')}`, {
          description:
            res.failed.length > 3 ? `and ${res.failed.length - 3} more` : '',
        })
      queryClient.invalidateQueries({ queryKey: [BOARD_QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: ['admin-allocations'] })
      queryClient.invalidateQueries({ queryKey: ['allocation-overview'] })
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setConfirmAll(false)
      onClose()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <BaseDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={
        quota
          ? `Distribute ${quota.flight.flight_number} ${quota.flight.route}`
          : 'Distribute a flight'
      }
      description='Fixed: seats taken out of the flight for the agency. Pool: the agencies sell the free seats together, each up to its limit.'
      maxWidth='3xl'
      submitButton={{
        text: 'Save quota',
        onClick: () =>
          !toSeries && deadlineChanges.length > 0
            ? setConfirmAll(true)
            : save.mutate(false),
        loading: save.isPending,
        disabled: !quota || incomplete || over.length > 0,
      }}
    >
      <div className='grid gap-4'>
        {!initialFlightId && (
          <div className='grid gap-1.5'>
            <Label>Flight</Label>
            <SimpleSelect
              value={flightId ? String(flightId) : undefined}
              onValueChange={(v) => setFlightId(Number(v))}
              items={flights}
              placeholder='Choose a flight'
            />
          </div>
        )}

        {flightId && isLoading && (
          <div className='text-muted-foreground flex justify-center py-8'>
            <Loader2 className='size-5 animate-spin' />
          </div>
        )}

        {quota && (
          <>
            {/* what stays free per cabin, as you type */}
            <div className='grid gap-2 rounded-lg border p-3'>
              <div className='flex items-center justify-between text-sm'>
                <span className='font-medium'>
                  {givenPercent}% of {capacity} seats given
                </span>
                <span
                  className={cn(
                    'font-mono text-xs',
                    freeAfter < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-muted-foreground'
                  )}
                >
                  {freeAfter} free
                </span>
              </div>
              <div className='bg-muted h-2 overflow-hidden rounded-full'>
                <div
                  className={cn(
                    'h-full rounded-full',
                    givenPercent > 100
                      ? 'bg-rose-500'
                      : givenPercent === 100
                        ? 'bg-emerald-500'
                        : 'fm-gradient'
                  )}
                  style={{ width: `${Math.min(100, givenPercent)}%` }}
                />
              </div>
              <div className='flex flex-wrap gap-3 text-xs'>
                {cabinsAfter.map((c) => (
                  <span
                    key={c.cabin_class}
                    className={cn(
                      'font-mono',
                      c.free < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-muted-foreground'
                    )}
                  >
                    {c.cabin_class}: {c.given} fixed · {c.free} free of{' '}
                    {c.seats}
                  </span>
                ))}
              </div>
            </div>

            <div className='divide-y rounded-lg border'>
              <div className='text-muted-foreground grid grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)_6.5rem_2rem] gap-2 px-3 py-2 text-xs font-medium'>
                <span>Agency</span>
                <span>Type</span>
                <span>Seats</span>
                <span title='Prices from the fare settings, with their rules'>
                  Price
                </span>
                <span />
              </div>
              {rows.map((r) => (
                <div
                  key={r.key}
                  className={cn(
                    'grid grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)_6.5rem_2rem] items-center gap-2 px-3 py-2',
                    r.inactive && INACTIVE_ROW
                  )}
                  title={
                    r.inactive
                      ? 'Inactive agency: its seats can be lowered or removed, not raised'
                      : undefined
                  }
                >
                  <SimpleSelect
                    value={r.agency_id || undefined}
                    onValueChange={(v) => update(r.key, { agency_id: v })}
                    items={agencies.filter(
                      (a) =>
                        a.value === r.agency_id || !usedAgencies.has(a.value)
                    )}
                    placeholder='Agency'
                  />
                  <SimpleSelect
                    value={r.mode}
                    onValueChange={(v) =>
                      update(r.key, { mode: v as AllocationMode })
                    }
                    items={MODES}
                  />
                  {r.mode === 'pool' ? (
                    <Input
                      type='number'
                      min={0}
                      placeholder='No limit'
                      aria-label='Limit'
                      value={r.limit}
                      onChange={(e) =>
                        update(r.key, {
                          limit:
                            e.target.value === ''
                              ? ''
                              : Math.max(0, Number(e.target.value)),
                        })
                      }
                    />
                  ) : (
                    <div className='flex gap-1.5'>
                      {quota.cabins.map((c) => (
                        <label key={c.cabin_class} className='relative flex-1'>
                          <span className='text-muted-foreground pointer-events-none absolute start-2 top-1/2 -translate-y-1/2 font-mono text-xs'>
                            {c.cabin_class}
                          </span>
                          <Input
                            type='number'
                            min={0}
                            className='ps-6'
                            aria-label={`${c.cabin_class} seats`}
                            value={r.cabins[c.cabin_class] ?? ''}
                            onChange={(e) =>
                              update(r.key, {
                                cabins: {
                                  ...r.cabins,
                                  [c.cabin_class]:
                                    e.target.value === ''
                                      ? ''
                                      : Math.max(0, Number(e.target.value)),
                                },
                              })
                            }
                          />
                        </label>
                      ))}
                    </div>
                  )}
                  <label
                    className='flex items-center gap-1.5 text-xs'
                    title={
                      r.released
                        ? `${r.released} unsold seat(s) given back at the names deadline`
                        : undefined
                    }
                  >
                    <Checkbox
                      checked={r.published}
                      onCheckedChange={(v) =>
                        update(r.key, { published: v === true })
                      }
                    />
                    Published
                    {r.released ? (
                      <span className='font-mono text-amber-600 dark:text-amber-400'>
                        −{r.released}
                      </span>
                    ) : null}
                  </label>
                  <Button
                    variant='ghost'
                    size='icon'
                    className='size-8'
                    aria-label='Remove'
                    onClick={() =>
                      setRows(
                        rows.filter((x) => x.key !== r.key),
                        r.allocation_id ? [...remove, r.allocation_id] : remove
                      )
                    }
                  >
                    <X className='size-4' />
                  </Button>
                </div>
              ))}
              <div className='px-3 py-2'>
                <Button
                  variant='outline'
                  size='sm'
                  className='h-8 gap-2'
                  onClick={() =>
                    setRows([
                      ...rows,
                      {
                        key: `new-${Date.now()}`,
                        agency_id: '',
                        mode: 'fixed',
                        cabins: Object.fromEntries(
                          quota.cabins.map((c) => [c.cabin_class, ''])
                        ),
                        limit: '',
                        published: false,
                        released: null,
                      },
                    ])
                  }
                >
                  <Plus className='size-4' />
                  Add agency
                </Button>
              </div>
            </div>

            {!toSeries && (
              <div className='flex flex-wrap items-end gap-3'>
                <div className='grid w-48 gap-1.5'>
                  <Label htmlFor='distribute-deadline'>Names deadline</Label>
                  <Input
                    id='distribute-deadline'
                    type='date'
                    max={departureDay || undefined}
                    value={deadlineValue}
                    onChange={(e) => setDeadline(e.target.value)}
                  />
                </div>
                {sameDay && (
                  <div className='grid w-48 gap-1.5'>
                    <Label htmlFor='distribute-deadline-hours'>
                      Hours before check-in
                    </Label>
                    <Input
                      id='distribute-deadline-hours'
                      type='number'
                      min={0}
                      max={48}
                      value={hoursValue}
                      onChange={(e) =>
                        setDeadlineHours(
                          e.target.value === ''
                            ? ''
                            : Math.max(0, Number(e.target.value))
                        )
                      }
                    />
                  </div>
                )}
              </div>
            )}
            <p className='text-muted-foreground text-xs'>
              Unsold fixed seats go back to the pool and direct sale when the
              names deadline passes. On the departure day names close the given
              hours before check-in opens (3 h before departure); once check-in
              is open no passenger can be added.
            </p>

            {seriesId && (
              <div className='grid gap-3 rounded-lg border p-3'>
                <label className='flex items-center gap-2 text-sm font-medium'>
                  <Checkbox
                    checked={series.on}
                    onCheckedChange={(v) =>
                      setSeries({ ...series, on: v === true })
                    }
                  />
                  Apply to every flight of this series
                </label>
                {series.on && (
                  <>
                    <div className='grid gap-3 sm:grid-cols-3'>
                      <div className='grid gap-1.5'>
                        <Label htmlFor='series-from'>From</Label>
                        <Input
                          id='series-from'
                          type='date'
                          value={seriesFrom}
                          onChange={(e) =>
                            setSeries({ ...series, from: e.target.value })
                          }
                        />
                      </div>
                      <div className='grid gap-1.5'>
                        <Label htmlFor='series-to'>To</Label>
                        <Input
                          id='series-to'
                          type='date'
                          value={seriesTo}
                          onChange={(e) =>
                            setSeries({ ...series, to: e.target.value })
                          }
                        />
                      </div>
                      <div className='grid gap-1.5'>
                        <Label htmlFor='series-deadline'>
                          Names deadline, days before
                        </Label>
                        <Input
                          id='series-deadline'
                          type='number'
                          min={0}
                          value={series.daysBefore}
                          onChange={(e) =>
                            setSeries({
                              ...series,
                              daysBefore:
                                e.target.value === ''
                                  ? ''
                                  : Math.max(0, Number(e.target.value)),
                            })
                          }
                        />
                      </div>
                      {Number(series.daysBefore || 0) === 0 && (
                        <div className='grid gap-1.5'>
                          <Label htmlFor='series-deadline-hours'>
                            Hours before check-in
                          </Label>
                          <Input
                            id='series-deadline-hours'
                            type='number'
                            min={0}
                            max={48}
                            value={series.hours}
                            onChange={(e) =>
                              setSeries({
                                ...series,
                                hours:
                                  e.target.value === ''
                                    ? ''
                                    : Math.max(0, Number(e.target.value)),
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                    <p className='text-muted-foreground text-xs'>
                      Each agency's allocation is updated or created on every
                      flight; other agencies and removed rows are left as they
                      are. Flights that cannot take it are skipped and listed.
                    </p>
                  </>
                )}
              </div>
            )}
            {over.length > 0 && (
              <p className='text-xs text-rose-600 dark:text-rose-400'>
                {over
                  .map((c) => `${c.cabin_class}: ${-c.free} seat(s) too many`)
                  .join(' · ')}{' '}
                — lower the fixed seats.
              </p>
            )}
          </>
        )}
      </div>
      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title='Change the names deadline for every agency?'
        desc={
          <div className='grid gap-2'>
            <p>
              The names deadline of{' '}
              {deadlineChanges
                .map((a) => a.agency.name ?? `#${a.agency.id}`)
                .join(', ')}{' '}
              becomes{' '}
              <span className='font-mono font-medium'>
                {deadlineValue}
                {sameDay ? ` · ${hoursToSend} h before check-in` : ''}
              </span>
              .
            </p>
            {releasedBack > 0 && (
              <p>
                {releasedBack} unsold seat(s) taken back at the old deadline go
                back to their agency when the new deadline is still ahead (as
                far as the flight has room).
              </p>
            )}
          </div>
        }
        confirmText='Change for all'
        isLoading={save.isPending}
        handleConfirm={() => save.mutate(true)}
      />
    </BaseDialog>
  )
}
