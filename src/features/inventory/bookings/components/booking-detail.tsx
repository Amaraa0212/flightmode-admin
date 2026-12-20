import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bookingService } from '@/services'
import { Ban, Mail, Phone, Ticket } from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, formatMnt } from '@/lib/utils'
import {
  BOOKING_SOURCE,
  BOOKING_STATUS,
  CABIN_CLASS,
  SEGMENT_STATUS,
} from '@/constants/status'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { useCan } from '@/stores/auth-store'
import { Skeleton } from '@/components/ui/skeleton'
import { InfoPill, StatusChip } from '@/components/status-chip'
import { pageConfig } from './config'
import { AirportTime } from '@/components/airport-time'
import { originOf } from '@/lib/airport-zones'

export function BookingDetail({
  id,
  onClose,
}: {
  id: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const { data: booking } = useQuery({
    queryKey: [pageConfig.queryKey, 'detail', id],
    queryFn: async () => (await bookingService.getById(id)).body,
  })
  const issue = useMutation({
    mutationFn: () => bookingService.issue(id),
    onSuccess: (res) => {
      toast.success(res.message)
      queryClient.invalidateQueries({ queryKey: [pageConfig.queryKey] })
    },
    onError: (error: Error) => toast.error(error.message),
  })
  const can = useCan()
  const [cancellingFlight, setCancellingFlight] = useState<{ pax: string; id: number; label: string } | null>(null)
  const cancelFlight = useMutation({
    mutationFn: (segmentId: number) => bookingService.cancelSegment(segmentId),
    onSuccess: (res) => {
      toast.success(res.message)
      setCancellingFlight(null)
      queryClient.invalidateQueries({ queryKey: [pageConfig.queryKey] })
    },
    onError: (error: Error) => toast.error(error.message),
  })
  const cancel = useMutation({
    mutationFn: () => bookingService.cancel(id),
    onSuccess: (res) => {
      toast.success(res.message)
      queryClient.invalidateQueries({ queryKey: [pageConfig.queryKey] })
      onClose()
    },
  })

  if (!booking) return <Skeleton className='h-96' />

  return (
    <div className='space-y-4 pb-6'>
      <div className='flex flex-wrap items-center gap-2'>
        <InfoPill label='PNR' value={booking.pnr} />
        <StatusChip value={booking.status} map={BOOKING_STATUS} size='md' />
        <StatusChip
          value={booking.source}
          map={BOOKING_SOURCE}
          size='md'
          dot={false}
        />
      </div>

      <div className='fm-inset grid grid-cols-2 gap-3 p-3 text-sm'>
        <div>
          <p className='text-muted-foreground text-xs'>Agency</p>
          <p className='font-medium'>{booking.agency?.name ?? 'Direct'}</p>
        </div>
        <div>
          <p className='text-muted-foreground text-xs'>Issued</p>
          <p className='font-mono'>
            {formatDate(booking.created_at, 'YYYY-MM-DD HH:mm')}
          </p>
        </div>
        <p className='flex items-center gap-2 text-xs'>
          <Mail className='size-3.5' />
          {booking.contact_email}
        </p>
        <p className='flex items-center gap-2 font-mono text-xs'>
          <Phone className='size-3.5' />
          {booking.contact_phone}
        </p>
      </div>

      <div className='space-y-2'>
        <p className='fm-label'>Passengers</p>
        {booking.passengers.map((p) => (
          <div key={p.id} className='fm-inset space-y-2 p-3'>
            <div className='flex items-center justify-between'>
              <p className='font-semibold'>
                {p.last_name}/{p.first_name}{' '}
                <span className='text-muted-foreground text-xs font-normal'>
                  {p.type} · {p.gender} · {p.date_of_birth}
                </span>
              </p>
              <span className='font-mono text-xs'>{p.document_number}</span>
            </div>
            {p.segments.map((s) => (
              <div
                key={s.id}
                className='bg-card flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border px-3 py-2 text-xs'
              >
                <span className='text-brand font-mono font-semibold'>
                  {s.flight_number}
                </span>
                <span>{s.route}</span>
                <span className='font-mono'>
                  <AirportTime at={s.departure_at} airport={originOf(s.route)} />
                </span>
                <StatusChip
                  value={s.cabin_class}
                  map={CABIN_CLASS}
                  dot={false}
                />
                <span className='font-mono'>RBD {s.fare_class}</span>
                <span className='font-mono'>ETKT {s.ticket_number ?? 'not issued'}</span>
                <span className='ms-auto font-mono'>
                  {formatMnt(s.total_amount)}
                </span>
                <StatusChip value={s.status} map={SEGMENT_STATUS} />
                {can('bookings.delete') &&
                  ['booked', 'waitlisted'].includes(s.status) &&
                  p.segments.some((x) => x.id !== s.id && x.status !== 'cancelled') && (
                    <button
                      type='button'
                      className='text-red-600 hover:underline dark:text-red-400'
                      onClick={() =>
                        setCancellingFlight({
                          pax: `${p.last_name}/${p.first_name}`,
                          id: s.id,
                          label: `${s.flight_number} ${s.route}`,
                        })
                      }
                    >
                      Cancel this flight
                    </button>
                  )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className='flex items-center justify-between border-t pt-3'>
        <span className='text-sm'>
          Total <b className='font-mono'>{formatMnt(booking.total_amount)}</b>
        </span>
        {booking.status === 'on_hold' && (
          <div className='ms-auto me-2 flex items-center gap-2'>
            {booking.ticketing_deadline_at && (
              <span className='text-muted-foreground font-mono text-xs'>
                TL{' '}
                {new Date(booking.ticketing_deadline_at).toLocaleString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
            <Button
              size='sm'
              className='gap-2'
              disabled={issue.isPending}
              onClick={() => issue.mutate()}
            >
              <Ticket className='size-4' />
              Issue tickets
            </Button>
          </div>
        )}
        {cancellingFlight && (
          <ConfirmDialog
            open
            onOpenChange={(o) => !o && setCancellingFlight(null)}
            title={`Cancel ${cancellingFlight.label} only?`}
            desc={`${cancellingFlight.pax} — PNR ${booking.pnr}: this flight is cancelled and its seat goes back to the quota. The other flights (flown or not) stay. Nothing is refunded: a round-trip price is on the first flight.`}
            confirmText='Cancel this flight'
            destructive
            isLoading={cancelFlight.isPending}
            handleConfirm={() => cancelFlight.mutate(cancellingFlight.id)}
          />
        )}
        {booking.status !== 'cancelled' && (
          <Button
            variant='destructive'
            size='sm'
            className='gap-2'
            disabled={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            <Ban className='size-4' />
            Cancel booking
          </Button>
        )}
      </div>
    </div>
  )
}
