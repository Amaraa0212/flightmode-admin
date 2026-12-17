import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { Armchair, FileSpreadsheet, UserPlus, Users } from 'lucide-react'
import { agencyPortalService, type AgencyQuota } from '@/services'
import type { NavigateFn } from '@/hooks/use-table-url-state'
import { Button } from '@/components/ui/button'
import { INACTIVE_ROW } from '@/components/inactive-agency-badge'
import { ResourcePage } from '@/components/resource/resource-page'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { pageConfig, QUOTA_PERIODS, QUOTA_VIEWS } from './components/config'
import { BookingDialog } from './components/booking-dialog'
import { ImportDialog } from './components/import-dialog'
import { PassengersDialog } from './components/passengers-dialog'
import { SeatDialog } from './components/seat-dialog'

const route = getRouteApi('/_authenticated/agency/quotas/')

/** Agency portal: the agency's seat quotas and the passengers sold on them */
export function AgencyQuotas() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const [open, setOpen] = useState<AgencyQuota | null>(null)
  const [booking, setBooking] = useState<AgencyQuota | null>(null)
  const [importing, setImporting] = useState<AgencyQuota | null>(null)
  const [seating, setSeating] = useState<AgencyQuota | null>(null)
  const routes = useQuery({
    queryKey: ['agency-quota-routes'],
    queryFn: agencyPortalService.quotaRoutes,
    staleTime: 5 * 60_000,
  })
  const period = search.period?.[0] ?? 'week'

  return (
    <>
      <ResourcePage
        {...pageConfig}
        search={search}
        navigate={navigate as unknown as NavigateFn}
        onRowClick={setOpen}
        filters={[
          ...(pageConfig.filters ?? []),
          {
            columnId: 'route',
            title: 'Route',
            options: (routes.data ?? []).map((r) => ({
              label: r.replace('-', ' → '),
              value: r,
            })),
          },
        ]}
        toolbarExtra={
          <Tabs
            value={period}
            onValueChange={(v) =>
              navigate({
                search: (prev) => ({
                  ...prev,
                  page: undefined,
                  period: v === 'week' ? undefined : [v],
                }),
              })
            }
          >
            <TabsList className='h-8'>
              {QUOTA_PERIODS.map((p) => (
                <TabsTrigger key={p.value} value={p.value} className='text-xs'>
                  {p.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
        // the airline made the agency inactive: its quotas can only be looked at
        rowClassName={(r) =>
          r.agency_active === false ? INACTIVE_ROW : undefined
        }
        beforeTable={
          <Tabs
            value={search.status?.[0] ?? 'upcoming'}
            onValueChange={(v) =>
              navigate({
                search: (prev) => ({
                  ...prev,
                  page: undefined,
                  status: v === 'upcoming' ? undefined : [v],
                }),
              })
            }
          >
            <TabsList>
              {QUOTA_VIEWS.map((v) => (
                <TabsTrigger key={v.value} value={v.value}>
                  {v.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
        customActions={(row) => (
          <div className='flex gap-1' onClick={(e) => e.stopPropagation()}>
            <Button
              size='sm'
              className='h-7 gap-1 px-2 text-xs'
              disabled={
                row.agency_active === false ||
                !row.is_open_for_names ||
                (row.remaining < 1 && !row.is_waitlist)
              }
              title={
                row.agency_active === false
                  ? 'Your agency is inactive for this airline — contact the airline'
                  : row.checkin_started
                  ? 'Check-in is open: passengers can no longer be added'
                  : !row.is_open_for_names
                  ? 'TKT deadline passed'
                  : row.remaining < 1
                    ? row.is_waitlist
                      ? 'Quota full — added to the waitlist (WL)'
                      : 'Quota full'
                    : 'Add passengers'
              }
              onClick={() => setBooking(row)}
            >
              <UserPlus className='size-3.5' />
              Add passengers
            </Button>
            {/* rights the airline gave the agency (Agents permission) */}
            {row.rights?.import_passengers && (
              <Button
                size='sm'
                variant='outline'
                className='h-7 gap-1 px-2 text-xs'
                disabled={row.agency_active === false || !row.is_open_for_names}
                title={
                  row.is_open_for_names
                    ? 'Import passengers from Excel'
                    : row.checkin_started
                      ? 'Check-in open'
                      : 'TKT deadline passed'
                }
                onClick={() => setImporting(row)}
              >
                <FileSpreadsheet className='size-3.5' />
                Excel
              </Button>
            )}
            {row.rights?.assign_seats && row.is_charter && (
              <Button
                size='sm'
                variant='outline'
                className='h-7 gap-1 px-2 text-xs'
                disabled={row.agency_active === false || !row.seats_open}
                title={row.seats_open ? 'Reserve seats for passengers' : 'Check-in started'}
                onClick={() => setSeating(row)}
              >
                <Armchair className='size-3.5' />
                Seats
              </Button>
            )}
            <Button size='sm' variant='secondary' className='h-7 gap-1 px-2 text-xs' onClick={() => setOpen(row)}>
              <Users className='size-3.5' />
              Passengers
            </Button>
          </div>
        )}
      />
      <PassengersDialog quota={open} onClose={() => setOpen(null)} />
      <BookingDialog quota={booking} onClose={() => setBooking(null)} />
      <ImportDialog quota={importing} onClose={() => setImporting(null)} />
      <SeatDialog quota={seating} onClose={() => setSeating(null)} />
    </>
  )
}
