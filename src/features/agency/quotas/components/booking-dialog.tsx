import { useState } from 'react'
import {
  get,
  useFieldArray,
  useForm,
  type FieldValues,
  type Path,
  type PathValue,
  type UseFormReturn,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Baby, Loader2, Plus, Search, Trash2, UserPlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { agencyPortalService, type AgencyHold, type AgencyQuota } from '@/services'
import { CountrySelect } from '@/components/country-select'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SsrPicker } from './ssr-picker'
import { ReturnPicker } from './return-picker'

/** Names as in the passport: Latin letters only (tickets, APIS and the DCS cannot take Cyrillic) */
export const latinName = (required: string) =>
  z
    .string()
    .trim()
    .min(1, required)
    .regex(/^[A-Za-z][A-Za-z '-]*$/, 'Use Latin letters (no Cyrillic or symbols)')
/** Country code of the passport issuer / nationality (MN, MNG) */
export const countryCode = (required: string) =>
  z
    .string()
    .trim()
    .min(2, required)
    .max(3)
    .regex(/^[A-Za-z]+$/, 'Latin letters (MN)')
export const passportNumber = z
  .string()
  .trim()
  .min(3, 'Enter the passport number')
  .regex(/^[A-Za-z0-9]+$/, 'Latin letters and digits only')

export const infant = z.object({
  last_name: latinName('Enter the last name'),
  first_name: latinName('Enter the first name'),
  gender: z.enum(['M', 'F']),
  date_of_birth: z.string().min(1, 'Enter the date of birth'),
  document_number: passportNumber,
  document_expires_at: z.string().min(1, 'Enter the expiry date'),
})

const passenger = z.object({
  last_name: latinName('Enter the last name'),
  first_name: latinName('Enter the first name'),
  gender: z.enum(['M', 'F']),
  date_of_birth: z.string().min(1, 'Enter the date of birth'),
  nationality: countryCode('Nationality (MN)'),
  document_number: passportNumber,
  document_issuing_country: countryCode('Issuing country (MN)'),
  document_expires_at: z.string().min(1, 'Enter the expiry date'),
  phone: z.string(),
  email: z.union([z.literal(''), z.email('Invalid email')]),
  cabin_class: z.string().min(1),
  ssr_codes: z.array(z.string()),
  infant: infant.nullable(),
})

export const schema = z.object({
  passengers: z.array(passenger).min(1),
  contact_phone: z.string().trim().min(6, 'Enter a contact phone'),
  contact_email: z.union([z.literal(''), z.email('Invalid email')]),
})
export type Form = z.infer<typeof schema>
type PassengerForm = Form['passengers'][number]

export const blank = (cabin: string): PassengerForm => ({
  last_name: '',
  first_name: '',
  gender: 'M',
  date_of_birth: '',
  nationality: 'MN',
  document_number: '',
  document_issuing_country: 'MN',
  document_expires_at: '',
  phone: '',
  email: '',
  cabin_class: cabin,
  ssr_codes: [],
  infant: null,
})

export type InfantForm = z.infer<typeof infant>

const blankInfant = (): InfantForm => ({
  last_name: '',
  first_name: '',
  gender: 'M',
  date_of_birth: '',
  document_number: '',
  document_expires_at: '',
})

/** Labelled field with its error underneath */
export function Field({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`grid content-start gap-1.5 ${className ?? ''}`}>
      <span className='text-muted-foreground text-xs font-medium'>{label}</span>
      {children}
      {error && <span className='text-destructive text-[11px]'>{error}</span>}
    </label>
  )
}

/**
 * Agency agent: add passengers on a quota — one booking (PNR) for everyone in the form.
 * A returning passenger is found by passport (this agency's earlier bookings) and filled in.
 * The API checks the remaining seats and the names deadline; the seats are taken from the quota.
 */
export function BookingDialog({
  quota,
  hold,
  onClose,
}: {
  quota: AgencyQuota | null
  /** names entered on the seats of this hold (its cabin and fare are fixed) */
  hold?: AgencyHold | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const cabins = hold ? [hold.cabin_class] : quota?.cabin_classes.length ? quota.cabin_classes : ['Y']
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    values: { passengers: [blank(cabins[0])], contact_phone: '', contact_email: '' },
  })
  const rows = useFieldArray({ control: form.control, name: 'passengers' })
  // pay later: seats kept without tickets until the fare's time limit (TL)
  const [onHold, setOnHold] = useState(false)
  // RT: the same passengers on a return quota (another airline's charter: open jaw)
  const [returnQuota, setReturnQuota] = useState<number | null>(null)
  // the dialog stays mounted: the next booking starts from an empty form
  const clear = () => {
    form.reset({ passengers: [blank(cabins[0])], contact_phone: '', contact_email: '' })
    setOnHold(false)
    setReturnQuota(null)
  }

  const book = useMutation({
    mutationFn: (v: Form) =>
      agencyPortalService.book(
        quota!.id,
        v.passengers,
        { phone: v.contact_phone, email: v.contact_email },
        hold ? { id: hold.id, allocation_fare_id: hold.allocation_fare_id } : undefined,
        onHold && !waitlist && !returnQuota,
        waitlist,
        hold ? null : returnQuota
      ),
    onSuccess: (res) => {
      toast.success(res.message)
      queryClient.invalidateQueries({ queryKey: ['agency-quotas'] })
      queryClient.invalidateQueries({ queryKey: ['agency-holds'] })
      queryClient.invalidateQueries({ queryKey: ['agency-flights'] })
      queryClient.invalidateQueries({ queryKey: ['agency-accounts'] })
      queryClient.invalidateQueries({ queryKey: ['agency-quota-passengers', quota?.id] })
      clear()
      onClose()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const remaining = hold ? hold.usage.remaining : (quota?.remaining ?? 0)
  // a full quota waitlists (WL) when the airline allows it — the agent cannot opt out, and a WL booking is not held
  const full = rows.fields.length > remaining
  const canWaitlist = !hold && !!quota?.is_waitlist
  const waitlist = full && canWaitlist
  const tooMany = full && !canWaitlist
  const errors = form.formState.errors

  return (
    <Dialog
      open={!!quota}
      onOpenChange={(open) => {
        if (open) return
        clear()
        onClose()
      }}
    >
      <DialogContent className='flex max-h-[92vh] flex-col gap-5 sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>
            Add passengers — {quota?.flight_number} {quota?.route}
          </DialogTitle>
          <DialogDescription>
            Seats left: <b>{remaining}</b> / {quota?.seats || '∞'}. All passengers go on one booking (PNR). Search a
            passenger booked before by passport to fill in their details.
          </DialogDescription>
        </DialogHeader>

        <form
          id='agency-booking'
          onSubmit={form.handleSubmit((v) => book.mutate(v))}
          className='-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1'
        >
          {rows.fields.map((row, i) => (
            <PassengerCard
              key={row.id}
              index={i}
              form={form}
              cabins={cabins}
              canRemove={rows.fields.length > 1}
              onRemove={() => rows.remove(i)}
              quotaId={quota?.id}
              infantsLeft={quota?.infants_left}
            />
          ))}

          <Button
            type='button'
            variant='outline'
            className='w-full gap-1.5 border-dashed'
            disabled={rows.fields.length >= remaining && !canWaitlist}
            onClick={() => rows.append(blank(cabins[0]))}
          >
            <Plus className='size-4' />
            Add another passenger
          </Button>

          {quota && !hold && <ReturnPicker quota={quota} value={returnQuota} onChange={setReturnQuota} />}

          <fieldset className='rounded-xl border p-4'>
            <legend className='px-1 text-sm font-semibold'>Contact</legend>
            <div className='grid gap-4 sm:grid-cols-2'>
              <Field label='Phone *' error={errors.contact_phone?.message}>
                <Input className='h-10' {...form.register('contact_phone')} placeholder='+976 9911 2233' />
              </Field>
              <Field label='Email' error={errors.contact_email?.message}>
                <Input className='h-10' type='email' {...form.register('contact_email')} placeholder='name@example.mn' />
              </Field>
            </div>
          </fieldset>
        </form>

        <DialogFooter className='items-center gap-2'>
          {tooMany && <span className='text-destructive me-auto text-xs'>Quota full: only {remaining} seat(s) left.</span>}
          <div className='me-auto flex flex-wrap items-center gap-4 text-xs'>
            <label
              className={`flex items-center gap-2 ${waitlist ? 'opacity-50' : ''}`}
              title='Ticket within the fare TL; nothing is charged before that (HK)'
            >
              <Checkbox
                checked={onHold && !waitlist && !returnQuota}
                disabled={waitlist || !!returnQuota}
                onCheckedChange={(v) => setOnHold(v === true)}
              />
              TL-HOLD
            </label>
            {!hold && (
              <label
                className='flex items-center gap-2 opacity-80'
                title={
                  waitlist
                    ? 'Quota full: the booking goes on the waitlist (WL)'
                    : canWaitlist
                      ? 'Waitlist is only possible once the quota is full'
                      : 'This quota does not allow a waitlist'
                }
              >
                <Checkbox checked={waitlist} disabled />
                Waitlist (WL)
              </label>
            )}
          </div>
          <Button type='button' variant='outline' onClick={onClose}>
            Cancel
          </Button>
          <Button type='submit' form='agency-booking' className='gap-2' disabled={book.isPending || tooMany}>
            {book.isPending ? <Loader2 className='size-4 animate-spin' /> : <UserPlus className='size-4' />}
            {waitlist ? 'Add to waitlist' : 'Create booking'} ({rows.fields.length} passenger(s))
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function PassengerCard({
  index,
  form,
  cabins,
  canRemove,
  onRemove,
  quotaId,
  infantsLeft,
  hideCabin,
}: {
  index: number
  form: UseFormReturn<Form>
  cabins: string[]
  canRemove: boolean
  onRemove: () => void
  /** the quota whose airline's SSRs can be picked */
  quotaId?: number | null
  /** infants the flights still take besides those already in the form (null: no limit) */
  infantsLeft?: number | null
  /** adding to an existing booking: its cabin is used */
  hideCabin?: boolean
}) {
  const [searching, setSearching] = useState(false)
  const name = <K extends keyof PassengerForm>(k: K) => `passengers.${index}.${k}` as const
  const error = (k: Exclude<keyof PassengerForm, 'infant'>) => form.formState.errors.passengers?.[index]?.[k]?.message

  /** Fill the card from this agency's earlier booking of the same passport */
  const lookup = async () => {
    const doc = form.getValues(name('document_number')).trim()
    if (doc.length < 3) return toast.info('Enter the passport number, then search.')
    setSearching(true)
    try {
      const found = await agencyPortalService.lookup(doc)
      if (!found) return toast.info(`${doc.toUpperCase()} — not booked before. Fill in the details.`)
      const set = (k: keyof PassengerForm, v: string | null | undefined) =>
        v && form.setValue(name(k), v as never, { shouldValidate: true })
      set('last_name', found.last_name)
      set('first_name', found.first_name)
      set('gender', found.gender)
      set('date_of_birth', found.date_of_birth)
      set('nationality', found.nationality)
      set('document_issuing_country', found.document_issuing_country)
      set('document_expires_at', found.document_expires_at)
      set('phone', found.phone)
      set('email', found.email)
      toast.success(`${found.last_name}/${found.first_name} — details filled in`)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSearching(false)
    }
  }

  return (
    <section className='bg-card/40 rounded-xl border p-4'>
      <div className='mb-4 flex items-center justify-between'>
        <p className='text-sm font-semibold'>Passenger {index + 1}</p>
        {canRemove && (
          <Button type='button' variant='ghost' size='sm' className='h-7 gap-1 text-xs' onClick={onRemove}>
            <Trash2 className='size-3.5' />
            Remove
          </Button>
        )}
      </div>

      {/* passport first: a returning passenger is filled in from it */}
      <div className='mb-4 grid gap-4 sm:grid-cols-[1fr_140px]'>
        <Field label='Passport number *' error={error('document_number')}>
          <div className='flex gap-2'>
            <Input
              className='h-10 font-mono uppercase'
              placeholder='E1234567'
              {...form.register(name('document_number'))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void lookup()
                }
              }}
            />
            <Button type='button' variant='secondary' className='h-10 gap-1.5' disabled={searching} onClick={lookup}>
              {searching ? <Loader2 className='size-4 animate-spin' /> : <Search className='size-4' />}
              Search
            </Button>
          </div>
        </Field>
        <Field label='Issuing country *' error={error('document_issuing_country')}>
          <CountrySelect
            value={form.watch(name('document_issuing_country'))}
            invalid={!!error('document_issuing_country')}
            onChange={(code) =>
              form.setValue(name('document_issuing_country'), code, { shouldValidate: true, shouldDirty: true })
            }
          />
        </Field>
      </div>

      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='Last name *' error={error('last_name')}>
          <Input className='h-10 uppercase' placeholder='BATTULGA' {...form.register(name('last_name'))} />
        </Field>
        <Field label='First name *' error={error('first_name')}>
          <Input className='h-10 uppercase' placeholder='ANU' {...form.register(name('first_name'))} />
        </Field>
      </div>

      <div className='mt-4 grid gap-4 sm:grid-cols-4'>
        <Field label='Gender'>
          <Select
            value={form.watch(name('gender'))}
            onValueChange={(v) => form.setValue(name('gender'), v as 'M' | 'F')}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='M'>Male (M)</SelectItem>
              <SelectItem value='F'>Female (F)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label='Date of birth *' error={error('date_of_birth')}>
          <Input className='h-10' type='date' {...form.register(name('date_of_birth'))} />
        </Field>
        <Field label='Nationality *' error={error('nationality')}>
          <Input className='h-10 uppercase' maxLength={3} {...form.register(name('nationality'))} />
        </Field>
        <Field label='Passport expiry *' error={error('document_expires_at')}>
          <Input className='h-10' type='date' {...form.register(name('document_expires_at'))} />
        </Field>
      </div>

      <div className='mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_120px]'>
        <Field label='Phone'>
          <Input className='h-10' placeholder='+976 9…' {...form.register(name('phone'))} />
        </Field>
        <Field label='Email' error={error('email')}>
          <Input className='h-10' type='email' {...form.register(name('email'))} />
        </Field>
        <Field label='Cabin' className={hideCabin ? 'hidden' : undefined}>
          <Select value={form.watch(name('cabin_class'))} onValueChange={(v) => form.setValue(name('cabin_class'), v)}>
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {cabins.map((c) => (
                <SelectItem key={c} value={c}>
                  {c === 'C' ? 'Business (C)' : c === 'Y' ? 'Economy (Y)' : c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className='mt-4'>
        <SsrPicker
          quotaId={quotaId}
          value={form.watch(name('ssr_codes')) ?? []}
          onChange={(codes) => form.setValue(name('ssr_codes'), codes)}
        />
      </div>

      <InfantSection
        form={form}
        base={`passengers.${index}.`}
        canAdd={
          infantsLeft === null ||
          infantsLeft === undefined ||
          (form.watch('passengers') ?? []).filter((p, i) => i !== index && p.infant).length < infantsLeft
        }
      />
    </section>
  )
}

/**
 * Infant on the adult's lap: its own ticket, no seat — the adult must be 12+, the infant under 2 on the flight date.
 * `base` is the adult's path in the form ('' or 'passengers.0.'); its `infant` is null when there is none.
 */
export function InfantSection<T extends FieldValues>({
  form,
  base,
  canAdd = true,
}: {
  form: UseFormReturn<T>
  base: string
  /** false: the aircraft takes no more infants on these flights */
  canAdd?: boolean
}) {
  const path = (k: string) => `${base}infant${k ? `.${k}` : ''}` as Path<T>
  const error = (k: keyof InfantForm) =>
    (get(form.formState.errors, path(k)) as { message?: string } | undefined)?.message

  if (!form.watch(path(''))) {
    return (
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='mt-3 h-8 gap-1.5 text-xs'
        disabled={!canAdd}
        title={canAdd ? undefined : 'The aircraft infant (INF) limit is reached'}
        onClick={() => form.setValue(path(''), blankInfant() as PathValue<T, Path<T>>)}
      >
        <Baby className='size-4' />
        {canAdd ? 'Add infant' : 'No infant places left (INF)'}
      </Button>
    )
  }

  return (
    <div className='mt-4 rounded-lg border border-dashed p-3'>
      <div className='mb-3 flex items-center justify-between'>
        <p className='flex items-center gap-1.5 text-sm font-semibold'>
          <Baby className='size-4' />
          Infant (INF, under 2)
        </p>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className='h-7 gap-1 text-xs'
          onClick={() => form.setValue(path(''), null as PathValue<T, Path<T>>)}
        >
          <X className='size-3.5' />
          Remove
        </Button>
      </div>
      <div className='grid gap-4 sm:grid-cols-3'>
        <Field label='Last name *' error={error('last_name')}>
          <Input className='h-10 uppercase' {...form.register(path('last_name'))} />
        </Field>
        <Field label='First name *' error={error('first_name')}>
          <Input className='h-10 uppercase' {...form.register(path('first_name'))} />
        </Field>
        <Field label='Gender'>
          <Select
            value={form.watch(path('gender'))}
            onValueChange={(v) => form.setValue(path('gender'), v as PathValue<T, Path<T>>)}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='M'>Male (M)</SelectItem>
              <SelectItem value='F'>Female (F)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label='Date of birth *' error={error('date_of_birth')}>
          <Input className='h-10' type='date' {...form.register(path('date_of_birth'))} />
        </Field>
        <Field label='Passport number *' error={error('document_number')}>
          <Input className='h-10 font-mono uppercase' {...form.register(path('document_number'))} />
        </Field>
        <Field label='Passport expiry *' error={error('document_expires_at')}>
          <Input className='h-10' type='date' {...form.register(path('document_expires_at'))} />
        </Field>
      </div>
    </div>
  )
}
