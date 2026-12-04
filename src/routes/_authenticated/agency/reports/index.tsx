import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { AgencyReports } from '@/features/agency/reports'

const searchSchema = z.object({
  view: z.enum(['station', 'pnl']).optional().catch(undefined),
  flight: z.number().optional().catch(undefined),
  start_day: z.string().optional().catch(undefined),
  end_day: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/agency/reports/')({
  validateSearch: searchSchema,
  component: AgencyReports,
})
