import { OpenButton } from '../components/shared/Access'
import { Card, DataTable, Metric, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { money, num, sum } from '../utils/format'

export function CampaignsPage() {
  const { db } = useErp()
  const { campaigns } = db
  const spend = sum(campaigns, (c) => c.spend)
  const sales = sum(campaigns, (c) => c.sales)
  return (
    <>
      <PageTitle
        title="Campañas y pauta"
        subtitle="Inversión publicitaria y resultados atribuidos · datos manuales"
      >
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'campaign' }}>
          Nueva campaña
        </OpenButton>
      </PageTitle>
      <div className="grid g4">
        <Metric label="Inversión" value={money(spend)} detail="Registrada" icon="megaphone" />
        <Metric label="Leads" value={sum(campaigns, (c) => c.leads)} detail="Registrados" icon="users" />
        <Metric label="Ventas atribuidas" value={money(sales)} detail="Datos ilustrativos" icon="cart" />
        <Metric label="ROAS" value={`${num(sales / (spend || 1))}×`} detail="Ventas / inversión" icon="chart" />
      </div>
      <Card title="Campañas activas" className="gap">
        <DataTable
          heads={['Campaña', 'Plataforma', 'Inversión', 'Leads', 'Ventas atrib.', 'ROAS', '']}
          rows={campaigns.map((c, index) => ({
            key: index,
            cells: [
              c.name,
              c.platform,
              money(c.spend),
              c.leads,
              money(c.sales),
              `${num(c.spend ? c.sales / c.spend : 0)}×`,
              <OpenButton variant="small" icon="edit" overlay={{ type: 'campaign', index }}>
                Editar
              </OpenButton>,
            ],
          }))}
        />
      </Card>
    </>
  )
}
