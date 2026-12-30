import { GoLink, OpenButton } from '../components/shared/Access'
import { ReqSummary } from '../components/shared/ReqSummary'
import { TeamTable } from '../components/shared/TeamTable'
import { Bar, Card, Flag, Metric, MiniStats, PageTitle, RowLine } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { channels, SALE_STAGE, STALLED_DAYS } from '../data/constants'
import { ROLE } from '../data/users'
import { canSeeCosts, canSeePrices, hasRole } from '../services/permissions'
import { isStale, margin } from '../services/catalog'
import { customerError } from '../services/customers'
import { hasPendingCost } from '../services/quotes'
import { ALERT_KIND } from '../services/saleAlerts'
import { reqStats } from '../services/requirements'
import {
  confirmedSales,
  hasInvoice,
  isOverdue,
  LINK_PENDING,
  netInvoice,
  netPaid,
  pendingAdjustments,
} from '../services/sales'
import { visibleTeam } from '../services/users'
import { concernsUser } from '../services/workload'
import { money, num, sum } from '../utils/format'

const channelTones = [undefined, 'gray', 'light', undefined] as const

export function DashboardPage() {
  const { db, insights, user, canView } = useErp()
  const showSales = canSeePrices(user) && hasRole(user, ROLE.sales, ROLE.purchases, ROLE.finance)
  const showCosts = canSeeCosts(user)
  const sales = confirmedSales(db.sales)
  const costedSales = sales.filter((s) => !hasPendingCost(s.lines))
  const pendingCosts = sales.length - costedSales.length
  const featuredTeam = visibleTeam(db)
    .filter((u) => ['Marketing', 'Tecnología'].includes(u.department))
    .slice(0, 6)
  const openSales = db.sales.filter((s) => !s.cancelled)
  const totalSales = sum(sales, (s) => s.amount)
  const invoiced = sales.filter(hasInvoice)
  const spend = sum(db.campaigns, (c) => c.spend)
  const attributed = sum(db.campaigns, (c) => c.sales)
  const requirements = reqStats(db.requests.filter((r) => concernsUser(user, r)))
  const alerts = db.alerts.filter((a) => !a.read)
  const salesNotices = insights.notices.filter((n) => n.listed)
  const noticeCount = (kind: string) => salesNotices.filter((a) => a.kind === kind).length

  return (
    <>
      <PageTitle title="Visión general" subtitle="Control comercial, operativo y de productividad de Positronics">
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'req-new' }}>
          Nuevo requerimiento
        </OpenButton>
      </PageTitle>

      {showSales && (
        <div className="grid g4">
          <Metric
            label="Ventas confirmadas"
            value={money(totalSales)}
            detail={`${sales.length} operaciones`}
            icon="cart"
          />
          <Metric
            label="Ventas facturadas"
            value={money(sum(invoiced, netInvoice))}
            detail="Comprobantes adjuntos de prueba"
            icon="receipt"
          />
          <Metric
            label="Ventas cobradas"
            value={money(sum(sales, netPaid))}
            detail="Cobros registrados"
            icon="wallet"
          />
          {showCosts && (
            <Metric
              label="Margen estimado"
              value={money(sum(costedSales, (s) => s.amount - s.cost))}
              detail={
                pendingCosts ? `Sin contar ${pendingCosts} con costo pendiente` : 'Antes de otros costos e impuestos'
              }
              icon="pie"
            />
          )}
        </div>
      )}

      <div className="grid g2 gap">
        {showSales && (
          <Card title="Ventas por canal" action={<GoLink to="crm">Ver CRM</GoLink>}>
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
        )}
        {canView('campaigns') && (
          <Card
            title="Generación de demanda"
            action={<GoLink to="campaigns">Campañas</GoLink>}
          >
            <MiniStats
              items={[
                { value: money(spend), label: 'Pauta' },
                { value: sum(db.campaigns, (c) => c.leads), label: 'Leads' },
                { value: `${num(spend ? attributed / spend : 0)}×`, label: 'ROAS demo' },
              ]}
            />
            {showSales && (
              <>
                <RowLine label="Prospectos en CRM">
                  <b>{openSales.filter((s) => s.stage === SALE_STAGE.prospect).length}</b>
                </RowLine>
                <RowLine label="Cotizaciones activas">
                  <b>
                    {money(
                      sum(
                        openSales.filter((s) => s.stage === SALE_STAGE.quote),
                        (s) => s.amount,
                      ),
                    )}
                  </b>
                </RowLine>
              </>
            )}
          </Card>
        )}
      </div>

      <div className="grid g2 gap">
        {canView('marketing') && <ReqSummary area="Marketing" />}
        {canView('technology') && <ReqSummary area="Tecnología" />}
      </div>

      <div className="grid g2 gap">
        {canView('catalogUpdates') && (
          <Card
            title="Inteligencia de abastecimiento"
            action={<GoLink to="catalogUpdates">Ver costos</GoLink>}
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
        )}
        <Card
          title="Alertas y aprobaciones"
          action={<GoLink to="inbox">Ver bandeja</GoLink>}
        >
          <RowLine label="Requerimientos atrasados">
            <Flag color="red">{requirements.late} pendientes</Flag>
          </RowLine>
          <RowLine label="Requerimientos por aprobar">
            <Flag color="yellow">{requirements.approval} pendientes</Flag>
          </RowLine>
          {hasRole(user, ROLE.sales) && (
            <>
              <RowLine label="Cotizaciones por vencer o sin vigencia">
                <Flag color="yellow">{noticeCount(ALERT_KIND.quote)} cotizaciones</Flag>
              </RowLine>
              <RowLine label="Posibles ventas duplicadas">
                <Flag color="red">{noticeCount(ALERT_KIND.duplicate)} operaciones</Flag>
              </RowLine>
            </>
          )}
          {hasRole(user, ROLE.sales, ROLE.purchases, ROLE.warehouse, ROLE.finance) && (
            <RowLine label={`Ventas detenidas ${STALLED_DAYS} días o más`}>
              <Flag color="yellow">{noticeCount(ALERT_KIND.stalled)} operaciones</Flag>
            </RowLine>
          )}
          {showCosts && (
            <RowLine label="Productos con margen bajo">
              <Flag color="yellow">
                {db.products.filter((p) => margin(p) < db.settings.margin).length} productos
              </Flag>
            </RowLine>
          )}
          <RowLine label="Pedidos en seguimiento">
            <Flag color="blue">
              {openSales.filter((s) => s.stage >= SALE_STAGE.dispatch && s.stage <= SALE_STAGE.delivery).length}{' '}
              operaciones
            </Flag>
          </RowLine>
        </Card>
      </div>

      {canView('financialApprovals') && (
        <Card
        title="Control financiero"
        className="gap"
        action={<GoLink to="financialApprovals">Ver aprobaciones</GoLink>}
      >
        <RowLine label="Clientes con ficha completa">
          <b>{db.customers.filter((c) => !customerError(c)).length}</b>
        </RowLine>
        <RowLine label="Solicitudes de enlaces">
          <Flag color="yellow">
            {db.sales.flatMap((s) => s.links).filter((l) => l.status === LINK_PENDING).length} pendientes
          </Flag>
        </RowLine>
        <RowLine label="Solicitudes de ajustes">
          <Flag color="yellow">{db.sales.flatMap(pendingAdjustments).length} pendientes</Flag>
        </RowLine>
        <RowLine label="Cartera vencida">
          <Flag color="red">{db.sales.filter(isOverdue).length} operaciones</Flag>
        </RowLine>
      </Card>
      )}

      {canView('team') && (
        <Card
        title="Equipo y productividad"
        className="gap"
        action={<GoLink to="team">Ver colaboradores</GoLink>}
      >
        <TeamTable members={featuredTeam} />
      </Card>
      )}
    </>
  )
}
