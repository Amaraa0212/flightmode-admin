import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { agencyPortalService } from '@/services'
import { saveBlob } from '@/services/api/shared/client'
import {
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { destinationOf, originOf } from '@/lib/airport-zones'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AirportTime } from '@/components/airport-time'
import { DateRangePicker } from '@/components/date-range-picker'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/page-header'
import { ReconciliationView } from '@/features/reports/pnl/reconciliation'

const route = getRouteApi('/_authenticated/agency/reports/')

const STATUS_LABELS: Record<string, string> = {
  scheduled: 'Scheduled',
  checkin_open: 'Check-in open',
  checkin_closed: 'Check-in closed',
  gate_closed: 'Gate closed',
  departed: 'Departed',
  cancelled: 'Cancelled',
}

function Empty({ colSpan, children }: { colSpan: number; children: string }) {
  return (
    <TableRow>
      <TableCell
        colSpan={colSpan}
        className='text-muted-foreground py-10 text-center'
      >
        {children}
      </TableCell>
    </TableRow>
  )
}

/** Departed flights of the agency's quotas: the airline's times and the agency's own passengers and bags */
function StationReport({ from, to }: { from?: string; to?: string }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['agency-station-report', from, to],
    queryFn: async () =>
      (await agencyPortalService.stationReport(from, to)).body,
  })
  const total = (
    key: 'booked' | 'flown' | 'no_show' | 'baggage_pieces' | 'baggage_weight_kg'
  ) => data.reduce((sum, r) => sum + Number(r[key]), 0)

  return (
    <div className='fm-panel overflow-auto'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Departure</TableHead>
            <TableHead>Flight</TableHead>
            <TableHead>Route</TableHead>
            <TableHead>Off-block</TableHead>
            <TableHead>Takeoff</TableHead>
            <TableHead>ETA</TableHead>
            <TableHead>Delay reason</TableHead>
            <TableHead className='text-end'>Booked</TableHead>
            <TableHead className='text-end'>Flown</TableHead>
            <TableHead className='text-end'>No-show</TableHead>
            <TableHead className='text-end'>Bags</TableHead>
            <TableHead className='text-end'>Bag kg</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={12} className='py-10 text-center'>
                <Loader2 className='text-muted-foreground mx-auto size-5 animate-spin' />
              </TableCell>
            </TableRow>
          ) : !data.length ? (
            <Empty colSpan={12}>
              No departed flights of your quotas in this period.
            </Empty>
          ) : (
            <>
              {data.map((r) => (
                <TableRow key={r.flight_id}>
                  <TableCell>
                    <AirportTime
                      at={r.departure_at}
                      airport={originOf(r.route)}
                    />
                  </TableCell>
                  <TableCell className='font-mono font-semibold'>
                    {r.flight_number}
                  </TableCell>
                  <TableCell className='font-mono'>{r.route}</TableCell>
                  <TableCell>
                    <AirportTime
                      at={r.off_block_at}
                      airport={originOf(r.route)}
                      format='HH:mm'
                    />
                  </TableCell>
                  <TableCell>
                    <AirportTime
                      at={r.takeoff_at}
                      airport={originOf(r.route)}
                      format='HH:mm'
                    />
                  </TableCell>
                  <TableCell>
                    <AirportTime
                      at={r.estimated_arrival_at}
                      airport={destinationOf(r.route)}
                      format='HH:mm'
                    />
                  </TableCell>
                  <TableCell className='text-muted-foreground text-xs'>
                    {r.delay_reason || '-'}
                  </TableCell>
                  <TableCell className='text-end font-mono'>
                    {r.booked}
                  </TableCell>
                  <TableCell className='text-end font-mono font-semibold'>
                    {r.flown}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-end font-mono',
                      r.no_show > 0 && 'text-rose-600 dark:text-rose-400'
                    )}
                  >
                    {r.no_show}
                  </TableCell>
                  <TableCell className='text-end font-mono'>
                    {r.baggage_pieces}
                  </TableCell>
                  <TableCell className='text-end font-mono'>
                    {r.baggage_weight_kg}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className='bg-muted/40 font-semibold'>
                <TableCell colSpan={7}>
                  Total · {data.length} flight(s)
                </TableCell>
                <TableCell className='text-end font-mono'>
                  {total('booked')}
                </TableCell>
                <TableCell className='text-end font-mono'>
                  {total('flown')}
                </TableCell>
                <TableCell className='text-end font-mono'>
                  {total('no_show')}
                </TableCell>
                <TableCell className='text-end font-mono'>
                  {total('baggage_pieces')}
                </TableCell>
                <TableCell className='text-end font-mono'>
                  {total('baggage_weight_kg')}
                </TableCell>
              </TableRow>
            </>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

/** The quota flights of the period on the left, on the right who of the agency's passengers flew, or the PNL telex */
function PnlView({
  from,
  to,
  flight,
  onPick,
}: {
  from?: string
  to?: string
  flight?: number
  onPick: (id: number) => void
}) {
  const flights = useQuery({
    queryKey: ['agency-report-flights', from, to],
    queryFn: async () =>
      (await agencyPortalService.reportFlights(from, to)).body,
  })
  const [mode, setMode] = useState<'result' | 'telex'>('result')
  const [downloading, setDownloading] = useState(false)
  const pnl = useQuery({
    queryKey: ['agency-pnl', flight],
    queryFn: async () => (await agencyPortalService.pnl(flight!)).body,
    enabled: !!flight && mode === 'telex',
  })
  const report = useQuery({
    queryKey: ['agency-pnl-reconciliation', flight],
    queryFn: async () =>
      (await agencyPortalService.reconciliation(flight!)).body,
    enabled: !!flight && mode === 'result',
  })
  const active = mode === 'result' ? report : pnl

  const downloadExcel = async () => {
    if (!report.data) return
    setDownloading(true)
    try {
      const { flight_number, departure_at } = report.data.flight
      await agencyPortalService.downloadReconciliation(
        flight!,
        `${flight_number}-${departure_at.slice(0, 10).replace(/-/g, '')}-pnl-report.xlsx`
      )
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className='grid gap-4 lg:grid-cols-[22rem_1fr]'>
      <div className='fm-panel max-h-[70vh] overflow-auto'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Flight</TableHead>
              <TableHead>Departure</TableHead>
              <TableHead className='text-end'>Pax</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {flights.isLoading ? (
              <TableRow>
                <TableCell colSpan={3} className='py-10 text-center'>
                  <Loader2 className='text-muted-foreground mx-auto size-5 animate-spin' />
                </TableCell>
              </TableRow>
            ) : !flights.data?.length ? (
              <Empty colSpan={3}>
                No flights of your quotas in this period.
              </Empty>
            ) : (
              flights.data.map((f) => (
                <TableRow
                  key={f.id}
                  className={cn(
                    'cursor-pointer',
                    f.id === flight && 'bg-primary/10'
                  )}
                  onClick={() => onPick(f.id)}
                >
                  <TableCell>
                    <div className='font-mono font-semibold'>
                      {f.flight_number}
                    </div>
                    <div className='text-muted-foreground font-mono text-xs'>
                      {f.route}
                    </div>
                  </TableCell>
                  <TableCell>
                    <AirportTime
                      at={f.departure_at}
                      airport={originOf(f.route)}
                    />
                    <div className='text-muted-foreground text-xs'>
                      {STATUS_LABELS[f.status] ?? f.status}
                    </div>
                  </TableCell>
                  <TableCell className='text-end font-mono'>
                    {f.passengers}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className='flex min-w-0 flex-col gap-4'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
            <TabsList>
              <TabsTrigger value='result'>Flown / No-show</TabsTrigger>
              <TabsTrigger value='telex'>PNL telex</TabsTrigger>
            </TabsList>
          </Tabs>
          {mode === 'result' ? (
            <Button
              variant='outline'
              size='sm'
              className='gap-2'
              disabled={!report.data || downloading}
              onClick={() => void downloadExcel()}
            >
              {downloading ? (
                <Loader2 className='size-4 animate-spin' />
              ) : (
                <FileSpreadsheet className='size-4' />
              )}
              Excel
            </Button>
          ) : (
            <div className='flex gap-2'>
              <Button
                variant='outline'
                size='sm'
                className='gap-2'
                disabled={!pnl.data}
                onClick={() => {
                  void navigator.clipboard.writeText(pnl.data?.text ?? '')
                  toast.success('PNL copied')
                }}
              >
                <Copy className='size-4' />
                Copy
              </Button>
              <Button
                variant='outline'
                size='sm'
                className='gap-2'
                disabled={!pnl.data}
                onClick={() =>
                  pnl.data &&
                  saveBlob(
                    new Blob([pnl.data.text], {
                      type: 'text/plain;charset=utf-8',
                    }),
                    pnl.data.filename
                  )
                }
              >
                <Download className='size-4' />
                .txt
              </Button>
            </div>
          )}
        </div>
        {!flight ? (
          <div className='fm-panel text-muted-foreground flex flex-col items-center justify-center gap-2 py-16 text-sm'>
            <FileText className='size-7' />
            Pick a flight to see who flew and its PNL.
          </div>
        ) : active.isError ? (
          <div className='fm-panel text-destructive py-10 text-center text-sm'>
            {(active.error as Error).message}
          </div>
        ) : mode === 'result' && report.data ? (
          <ReconciliationView key={flight} data={report.data} />
        ) : mode === 'telex' && pnl.data ? (
          <pre className='fm-panel overflow-auto p-5 font-mono text-xs leading-relaxed'>
            {pnl.data.text}
          </pre>
        ) : (
          <div className='fm-panel flex items-center justify-center py-16'>
            <Loader2 className='text-muted-foreground size-5 animate-spin' />
          </div>
        )}
      </div>
    </div>
  )
}

/** Agency portal reports on the quota flights — only the agency's own passengers */
export function AgencyReports() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const view = search.view ?? 'station'

  return (
    <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
      <PageHeader
        title='Reports'
        description='Station report and PNL of the flights you have quota on — your own passengers only'
        actions={
          <>
            <DateRangePicker
              value={{ start_day: search.start_day, end_day: search.end_day }}
              onChange={(r) =>
                navigate({
                  search: (prev) => ({
                    ...prev,
                    start_day: r.start_day,
                    end_day: r.end_day,
                  }),
                })
              }
              placeholder={
                view === 'station' ? 'This month' : 'Last 7 / next 30 days'
              }
              allowClear
            />
            <Tabs
              value={view}
              onValueChange={(v) =>
                navigate({
                  search: (prev) => ({
                    ...prev,
                    view: v === 'station' ? undefined : (v as 'pnl'),
                  }),
                })
              }
            >
              <TabsList>
                <TabsTrigger value='station'>Station report</TabsTrigger>
                <TabsTrigger value='pnl'>PNL</TabsTrigger>
              </TabsList>
            </Tabs>
          </>
        }
      />
      {view === 'station' ? (
        <StationReport from={search.start_day} to={search.end_day} />
      ) : (
        <PnlView
          from={search.start_day}
          to={search.end_day}
          flight={search.flight}
          onPick={(id) =>
            navigate({ search: (prev) => ({ ...prev, flight: id }) })
          }
        />
      )}
    </Main>
  )
}
