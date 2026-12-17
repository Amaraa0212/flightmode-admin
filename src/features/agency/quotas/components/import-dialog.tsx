import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { agencyPortalService, type AgencyQuota } from '@/services'
import { ApiError } from '@/services/api/shared/client'
import { Download, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'
import { BaseDialog } from '@/components/ui/base-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ReturnPicker } from './return-picker'

/** Columns read by the API (PassengerImportService); person_code = SAP number for online check-in */
const COLUMNS = [
  'firstname',
  'lastname',
  'sex',
  'dob',
  'nationality',
  'passport_number',
  'issued_state',
  'expire_date',
  'email',
  'phone',
  'person_code',
  'cabin',
  'agent_contact',
  'booking_group',
]
// two passengers of one booking (same booking_group → one PNR)
const SAMPLE = [
  [
    'BAT',
    'DORJ',
    'M',
    '1990-05-01',
    'MN',
    'E1234567',
    'MN',
    '2030-01-01',
    '',
    '99112233',
    '123456',
    'Y',
    '',
    'A',
  ],
  [
    'SARAA',
    'DORJ',
    'F',
    '1992-03-10',
    'MN',
    'E7654321',
    'MN',
    '2030-01-01',
    '',
    '99112233',
    '',
    'Y',
    '',
    'A',
  ],
]

function downloadTemplate() {
  const csv = `${[COLUMNS, ...SAMPLE].map((r) => r.join(',')).join('\n')}\n`
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'passengers-template.csv'
  link.click()
  URL.revokeObjectURL(url)
}

type NoRoom = { free: number; new: number; in_file: number; flight: string }

/** Agency portal: passenger list of a quota from Excel / CSV (Agents permission "Excel import") */
export function ImportDialog({
  quota,
  onClose,
}: {
  quota: AgencyQuota | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [file, setFile] = useState<File | null>(null)
  // null until ticked: OT syncs by default (the report is the full list each time), others add
  const [picked, setPicked] = useState<boolean | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  // the file needs more seats than the quota has left (OT report)
  const [noRoom, setNoRoom] = useState<NoRoom | null>(null)
  // RT: the return quota every name also goes on
  const [returnQuota, setReturnQuota] = useState<number | null>(null)
  // the agency uploads Oyu Tolgoi's transport report as it comes
  const ot = !!quota?.import_ot
  const replace = picked ?? ot

  const close = () => {
    setFile(null)
    setPicked(null)
    setReturnQuota(null)
    setErrors([])
    setNoRoom(null)
    onClose()
  }

  const upload = useMutation({
    mutationFn: () =>
      agencyPortalService.importPassengers(
        quota!.id,
        file!,
        replace,
        returnQuota
      ),
    onSuccess: (res) => {
      toast.success(res.message)
      queryClient.invalidateQueries({ queryKey: ['agency-quotas'] })
      queryClient.invalidateQueries({ queryKey: ['agency-quota-passengers'] })
      close()
    },
    onError: (error: Error) => {
      // every wrong row is listed; nothing was saved
      const rows =
        error instanceof ApiError
          ? (error.context?.errors as string[] | undefined)
          : undefined
      setErrors(rows ?? [])
      setNoRoom(
        error instanceof ApiError && error.code === 'import_no_room'
          ? (error.context as unknown as NoRoom)
          : null
      )
      toast.error(error.message)
    },
  })

  return (
    <BaseDialog
      open={!!quota}
      onOpenChange={(open) => !open && close()}
      title={ot ? 'Excel import — OT' : 'Excel import'}
      description={
        quota
          ? `${quota.flight_number} ${quota.route} · ${quota.remaining} seat(s) left`
          : undefined
      }
      maxWidth='lg'
      submitButton={{
        text: 'Import',
        onClick: () => upload.mutate(),
        loading: upload.isPending,
        disabled: !file,
      }}
    >
      <div className='grid gap-4'>
        {ot ? (
          <div className='rounded-lg border p-3 text-sm'>
            <p className='font-medium'>
              Oyu Tolgoi transport report (OTUB …xlsx)
            </p>
            <p className='text-muted-foreground mt-1'>
              Upload the file OT sends as it is. The{' '}
              <b>Passenger Name</b> (Mr./Mrs. First Last), <b>Profile SAP</b>{' '}
              (SAP number for online check-in) and <b>Profile Personal Mobile</b>{' '}
              columns are read. Each worker gets their own PNR. Workers already on
              the quota (same SAP, or same name without SAP) are not added again. Any cabin with free seats is used.
              Workers past the free seats go on the <b>waitlist (WL)</b>, in file order.
            </p>
          </div>
        ) : (
          <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm'>
            <span className='text-muted-foreground'>
              One passenger per row. Rows with the same{' '}
              <b className='font-mono'>booking_group</b> become one booking (one PNR); empty means a PNR of its own.{' '}
              <b className='font-mono'>person_code</b> — SAP number (online
              check-in).
            </span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='h-8 gap-2'
              onClick={downloadTemplate}
            >
              <Download className='size-4' />
              Download template
            </Button>
          </div>
        )}

        {quota && (
          <ReturnPicker
            quota={quota}
            value={returnQuota}
            onChange={setReturnQuota}
          />
        )}

        <div className='grid gap-1.5'>
          <Label htmlFor='import-file'>File (.xlsx, .xls, .csv)</Label>
          <Input
            id='import-file'
            type='file'
            accept='.xlsx,.xls,.csv'
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null)
              setErrors([])
              setNoRoom(null)
            }}
          />
          {file && (
            <p className='text-muted-foreground flex items-center gap-1.5 text-xs'>
              <FileSpreadsheet className='size-3.5' />
              {file.name}
            </p>
          )}
        </div>

        <label className='flex items-start gap-2 text-sm'>
          <Checkbox
            className='mt-0.5'
            checked={replace}
            onCheckedChange={(v) => setPicked(v === true)}
          />
          {ot ? (
            <span>
              Match the file (sync)
              <span className='text-muted-foreground block text-xs'>
                Workers no longer in the file are cancelled. Workers in the file keep
                their booking, seat and check-in.
              </span>
            </span>
          ) : (
            <span>
              Replace the current passengers
              <span className='text-muted-foreground block text-xs'>
                Cancels every passenger on this quota and puts in the ones from the file.
              </span>
            </span>
          )}
        </label>

        {noRoom && (
          <div className='rounded-lg border border-rose-400/40 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-300'>
            <p className='font-semibold'>
              Not enough seats — nothing was saved
            </p>
            <p className='mt-1'>
              On {noRoom.flight} this quota can take only <b>{noRoom.free}</b> seat(s), but the
              file adds <b>{noRoom.new}</b> new passenger(s)
              {noRoom.in_file > noRoom.new &&
                ` (${noRoom.in_file - noRoom.new} already on the quota)`}
              . Short by: <b>{noRoom.new - noRoom.free}</b>.
            </p>
            <p className='mt-1 text-xs'>
              The flight's other seats are sold or in other agencies' fixed quotas.
              Ask the airline for more seats or for a waitlist on the quota.
            </p>
          </div>
        )}

        {errors.length > 0 && (
          <div className='max-h-48 overflow-y-auto rounded-lg border border-rose-400/40 bg-rose-500/5 p-3 text-xs text-rose-700 dark:text-rose-300'>
            <p className='mb-1 font-semibold'>
              Rows with errors — nothing was saved:
            </p>
            <ul className='list-disc ps-4'>
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </BaseDialog>
  )
}
