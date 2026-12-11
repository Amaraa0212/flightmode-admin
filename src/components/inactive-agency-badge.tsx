/** Row of an agency the airline made inactive (Agents permission): the quota stays, nothing can be booked on it */
export const INACTIVE_ROW = 'opacity-50'

export function InactiveAgencyBadge({
  title = 'Inactive: this agency cannot book passengers (Agents permission)',
}: {
  title?: string
}) {
  return (
    <span
      className='border-muted-foreground/40 bg-muted text-muted-foreground inline-block rounded border px-1.5 text-[10px] font-bold uppercase'
      title={title}
    >
      Inactive
    </span>
  )
}
