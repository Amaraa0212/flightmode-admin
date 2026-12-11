import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { agencyContractService, type Agency } from '@/services'
import { toast } from 'sonner'
import type { NavigateFn } from '@/hooks/use-table-url-state'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { col } from '@/components/resource/columns'
import { ResourcePage } from '@/components/resource/resource-page'
import { pageConfig } from './components/config'

const route = getRouteApi('/_authenticated/company/agency-access/')

export function AgencyAccess() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const queryClient = useQueryClient()

  const { data: airlines = [] } = useQuery({
    queryKey: ['admin-airline-list-simple'],
    queryFn: async () => (await agencyContractService.airlines()).body ?? [],
  })

  const { mutate: toggle } = useMutation({
    mutationFn: (vars: {
      agencyId: number
      airlineId: number
      active: boolean
    }) =>
      agencyContractService.setContract(
        vars.agencyId,
        vars.airlineId,
        vars.active
      ),
    onSuccess: (res) => {
      toast.success(res.message)
      queryClient.invalidateQueries({ queryKey: [pageConfig.queryKey] })
      // the quota screens dim an inactive agency
      for (const key of [
        'options',
        'form-options',
        'admin-allocations',
        'admin-allocations-board',
        'allocation-overview',
        'inventory',
        'admin-agencies',
      ])
        queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const { mutate: setRight } = useMutation({
    mutationFn: (vars: {
      agencyId: number
      airlineId: number
      right: 'can_import_passengers' | 'can_assign_seats'
      on: boolean
    }) =>
      agencyContractService.setRights(vars.agencyId, vars.airlineId, {
        [vars.right]: vars.on,
      }),
    onSuccess: (res) => {
      toast.success(res.message)
      queryClient.invalidateQueries({ queryKey: [pageConfig.queryKey] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const columns = useMemo(
    () => [
      ...pageConfig.columns,
      ...airlines.map((airline) =>
        col<Agency>(
          `airline_${airline.id}`,
          airline.iata_code,
          (r) => {
            const contract = r.airlines.find((a) => a.id === airline.id)
            // another airline's own sales channel cannot sell this airline
            if (r.owner_airline_id && r.owner_airline_id !== airline.id) {
              return (
                <span className='text-muted-foreground text-xs'>
                  Other airline's channel
                </span>
              )
            }
            return (
              <div className='grid gap-1.5'>
                <div className='flex items-center gap-2'>
                  <Switch
                    checked={!!contract?.contract_active}
                    onCheckedChange={(active) =>
                      toggle({ agencyId: r.id, airlineId: airline.id, active })
                    }
                    aria-label={`${r.name} sells ${airline.name}`}
                  />
                  <span className='text-muted-foreground text-xs'>
                    {contract
                      ? contract.contract_active
                        ? 'Active'
                        : 'Inactive'
                      : 'No contract'}
                  </span>
                </div>
                {/* rights besides selling: Excel import, seat reservation on charter flights (legacy OT) */}
                {contract?.contract_active && (
                  <div className='flex flex-wrap gap-x-3 gap-y-1'>
                    {(
                      [
                        ['can_import_passengers', 'Excel import'],
                        ['can_assign_seats', 'Seats (charter)'],
                      ] as const
                    ).map(([right, label]) => (
                      <label
                        key={right}
                        className='text-muted-foreground flex items-center gap-1.5 text-xs'
                      >
                        <Checkbox
                          checked={!!contract[right]}
                          onCheckedChange={(on) =>
                            setRight({
                              agencyId: r.id,
                              airlineId: airline.id,
                              right,
                              on: on === true,
                            })
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )
          },
          {
            accessor: (r) =>
              r.airlines.find((a) => a.id === airline.id)?.contract_active ??
              false,
          }
        )
      ),
    ],
    [airlines, toggle, setRight]
  )

  return (
    <ResourcePage
      {...pageConfig}
      columns={columns}
      search={search}
      navigate={navigate as unknown as NavigateFn}
    />
  )
}
