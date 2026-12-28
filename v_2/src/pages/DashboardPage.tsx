import { ReqSummary } from '../components/shared/ReqSummary'
import { TeamTable } from '../components/shared/TeamTable'
import { Bar, Button, Card, Flag, LinkButton, Metric, MiniStats, PageTitle, RowLine } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { channels, SALE_STAGE, team } from '../data/constants'
import { isStale, margin } from '../services/catalog'
import { reqStats } from '../services/requirements'
import { confirmedSales } from '../services/sales'
import { money, num, sum } from '../utils/format'

const channelTones = [undefined, 'gray', 'light', undefined] as const
const featuredTeam = team.filter((m) => ['Marketing', 'Tecnología'].includes(m.department)).slice(0, 6)

export function DashboardPage() {
  const { db, navigate, openOverlay } = useErp()
  const sales = confirmedSales(db.sales)
  const totalSales = sum(sales, (s) => s.amount)
  const invoiced = sales.filter((s) => s.stage >= SALE_STAGE.saleInvoice)
  const spend = sum(db.campaigns, (c) => c.spend)
  const attributed = sum(db.campaigns, (c) => c.sales)
  const requirements = reqStats(db.requests)
  const alerts = db.alerts.filter((a) => !a.read)

  return (
    <>
      <PageTitle title="Visión general" subtitle="Control comercial, operativo y de productividad de Positronics">
        <Button variant="primary" icon="plus" onClick={() => openOverlay({ type: 'req-new' })}>
          Nuevo requerimiento
        </Button>
      </PageTitle>

      <div className="grid g4">
        <Metric
          label="Ventas confirmadas"
          value={money(totalSales)}
          detail={`${sales.length} operaciones`}
          icon="cart"
        />
        <Metric
          label="Ventas facturadas"
          value={money(sum(invoiced, (s) => s.amount))}
          detail="Según etapas registradas"
          icon="receipt"
        />
        <Metric
          label="Ventas cobradas"
          value={money(sum(sales, (s) => s.paid))}
          detail="Cobros registrados"
          icon="wallet"
        />
        <Metric
          label="Margen estimado"
          value={money(sum(sales, (s) => s.amount - s.cost))}
          detail="Antes de otros costos e impuestos"
          icon="pie"
        />
      </div>

      <div className="grid g2 gap">
        <Card title="Ventas por canal" action={<LinkButton onClick={() => navigate('crm')}>Ver CRM</LinkButton>}>
          {channels.map((channel, i) => {
            const amount = sum(
              sales.filter((s) => s.channel === channel),
              (s) => s.amount,
            )
            return (
              <Bar
                key={channel}
                label={channel}
                value={money(amount)}
                percent={totalSales ? (amount / totalSales) * 100 : 0}
                tone={channelTones[i]}
              />
            )
          })}
        </Card>
        <Card
          title="Generación de demanda"
          action={<LinkButton onClick={() => navigate('campaigns')}>Campañas</LinkButton>}
        >
          <MiniStats
            items={[
              { value: money(spend), label: 'Pauta' },
              { value: sum(db.campaigns, (c) => c.leads), label: 'Leads' },
              { value: `${num(spend ? attributed / spend : 0)}×`, label: 'ROAS demo' },
            ]}
          />
          <RowLine label="Prospectos en CRM">
            <b>{db.sales.filter((s) => s.stage === SALE_STAGE.prospect).length}</b>
          </RowLine>
          <RowLine label="Cotizaciones activas">
            <b>
              {money(
                sum(
                  db.sales.filter((s) => s.stage === SALE_STAGE.quote),
                  (s) => s.amount,
                ),
              )}
            </b>
          </RowLine>
        </Card>
      </div>

      <div className="grid g2 gap">
        <ReqSummary area="Marketing" />
        <ReqSummary area="Tecnología" />
      </div>

      <div className="grid g2 gap">
        <Card
          title="Inteligencia de abastecimiento"
          action={<LinkButton onClick={() => navigate('catalogUpdates')}>Ver costos</LinkButton>}
        >
          <MiniStats
            items={[
              { value: db.products.length, label: 'Productos' },
              { value: alerts.length, label: 'Costos modificados', alert: true },
              { value: db.products.filter((p) => isStale(p, db.settings.days)).length, label: 'Por actualizar' },
            ]}
          />
          {alerts.slice(0, 3).map((a) => (
            <RowLine key={a.id} label={a.name}>
              <Flag color="red">
                {money(a.old)} → {money(a.new)}
              </Flag>
            </RowLine>
          ))}
        </Card>
        <Card
          title="Alertas y aprobaciones"
          action={<LinkButton onClick={() => navigate('inbox')}>Ver bandeja</LinkButton>}
        >
          <RowLine label="Requerimientos atrasados">
            <Flag color="red">{requirements.late} pendientes</Flag>
          </RowLine>
          <RowLine label="Requerimientos por aprobar">
            <Flag color="yellow">{requirements.approval} pendientes</Flag>
          </RowLine>
          <RowLine label="Productos con margen bajo">
            <Flag color="yellow">
              {db.products.filter((p) => margin(p) < db.settings.margin).length} productos
            </Flag>
          </RowLine>
          <RowLine label="Pedidos en seguimiento">
            <Flag color="blue">
              {db.sales.filter((s) => s.stage >= SALE_STAGE.dispatch && s.stage <= SALE_STAGE.delivery).length}{' '}
              operaciones
            </Flag>
          </RowLine>
        </Card>
      </div>

      <Card
        title="Equipo y productividad"
        className="gap"
        action={<LinkButton onClick={() => navigate('team')}>Ver colaboradores</LinkButton>}
      >
        <TeamTable members={featuredTeam} />
      </Card>
    </>
  )
}
