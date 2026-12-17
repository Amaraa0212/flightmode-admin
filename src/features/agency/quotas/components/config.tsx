import { agencyPortalService, type AgencyQuota } from '@/services'
import { brand, col, dateTime, mono } from '@/components/resource/columns'
import type { ResourcePageProps } from '@/components/resource/resource-page'
import { ScheduleChangeBadge } from '@/features/agency/schedule-change-badge'
import { AirportTime } from '@/components/airport-time'
import { originOf } from '@/lib/airport-zones'
import { InactiveAgencyBadge } from '@/components/inactive-agency-badge'

/** How far from today the quotas go (on the tab's side); week by default */
export const QUOTA_PERIODS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'all', label: 'All' },
] as const

export const pageConfig: Omit<ResourcePageProps<AgencyQuota, Record<string, never>>, 'search' | 'navigate'> = {
  title: 'My quotas',
  description: 'Seat quotas given to your agency — flight, sold / held / left seats, ticketing deadline',
  queryKey: 'agency-quotas',
  list: agencyPortalService.quotas,
  searchPlaceholder: 'Search flight number or route (OM225, PEK)',
  filters: [
    {
      columnId: 'sort',
      title: 'Sort',
      options: [
        { label: 'Departure: earliest first', value: 'asc' },
        { label: 'Departure: latest first', value: 'desc' },
      ],
    },
  ],
  exportFileName: 'agency-quotas.xlsx',
  columns: [
    col<AgencyQuota>('flight_number', 'Flight', (r) => (
      <div className='flex flex-col items-start gap-1'>
        {brand(r.flight_number)}
        {r.agency_active === false && (
          <InactiveAgencyBadge title='Your agency is inactive for this airline — contact the airline' />
        )}
        {r.is_cancelled && (
          <span className='rounded border border-rose-500/40 bg-rose-500/10 px-1.5 text-[10px] font-bold text-rose-700 uppercase dark:text-rose-300'>
            Cancelled
          </span>
        )}
        <ScheduleChangeBadge quotaId={r.id} changes={r.schedule_changes} />
      </div>
    )),
    // RT quota: the return flight under the outbound one, each with its own date
    col<AgencyQuota>('route', 'Route', (r) => (
      <div className='flex flex-col gap-1'>
        {mono(r.route)}
        {r.return_flight && <span className='text-muted-foreground font-mono text-xs'>↩ {r.return_flight}</span>}
      </div>
    )),
    col<AgencyQuota>('departure_at', 'Departure', (r) => (
      <div className='flex flex-col gap-1'>
        <AirportTime at={r.departure_at} airport={originOf(r.route)} />
        {r.return_departure_at && (
          <span className='text-muted-foreground text-xs'>↩ <AirportTime at={r.return_departure_at} airport={originOf(r.return_flight)} /></span>
        )}
      </div>
    )),
    col<AgencyQuota>('cabins', 'Cabins', (r) => mono(r.cabins || '-')),
    // held seats count against the quota too — show them, or sold + left does not add up
    col<AgencyQuota>('seats', 'Seats', (r) => (
      <span className='font-mono text-xs whitespace-nowrap' title={r.cabin_usage || undefined}>
        <b>{r.used}</b> sold
        {r.held > 0 && <span className='text-amber-600 dark:text-amber-400'> · {r.held} hold</span>}
        {' · '}
        <b>{r.remaining}</b> left
        <span className='text-muted-foreground'> / {r.seats || '∞'}</span>
        {/* infants the aircraft can still take (they need no seat) */}
        {r.infants_left !== null && r.infants_left !== undefined && (
          <span className={r.infants_left === 0 ? 'text-destructive' : 'text-muted-foreground'}> · INF {r.infants_left} left</span>
        )}
      </span>
    )),
    col<AgencyQuota>('names_deadline_at', 'TKT deadline', (r) => (
      <span className={r.is_open_for_names ? '' : 'text-rose-500'}>
        {r.names_deadline_at ? dateTime(r.names_deadline_at) : '-'}
        {!r.is_open_for_names && (
          <span className='ms-1 text-xs'>{r.checkin_started ? '(check-in open)' : '(closed)'}</span>
        )}
      </span>
    )),
  ],
}

/** Which quotas the list shows (`?status=["past"]`) */
export const QUOTA_VIEWS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Departed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'changed', label: 'Schedule changed' },
]
