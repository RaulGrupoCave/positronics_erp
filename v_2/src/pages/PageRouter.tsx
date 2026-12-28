import type { ReactNode } from 'react'
import { PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import type { ViewId } from '../types'
import { AdjustmentsPage } from './AdjustmentsPage'
import { AgreementsPage } from './AgreementsPage'
import { ApprovalsPage } from './ApprovalsPage'
import { BillingPage } from './BillingPage'
import { CalendarPage } from './CalendarPage'
import { CampaignsPage } from './CampaignsPage'
import { CatalogUpdatesPage } from './CatalogUpdatesPage'
import { CommissionsPage } from './CommissionsPage'
import { CreditsPage } from './CreditsPage'
import { CrmPage } from './CrmPage'
import { CronopostPage } from './CronopostPage'
import { CustomersPage } from './CustomersPage'
import { DashboardPage } from './DashboardPage'
import { DocumentsPage } from './DocumentsPage'
import { EcommercePage } from './EcommercePage'
import { FinancePage } from './FinancePage'
import { FinancialApprovalsPage } from './FinancialApprovalsPage'
import { InboxPage } from './InboxPage'
import { IntegrationsPage } from './IntegrationsPage'
import { PaymentLinksPage } from './PaymentLinksPage'
import { ProductsPage } from './ProductsPage'
import { QuotePage } from './QuotePage'
import { RequirementsPage } from './RequirementsPage'
import { RolesPage } from './RolesPage'
import { SalesStagePage } from './SalesStagePage'
import { SettingsPage } from './SettingsPage'
import { SuppliersPage } from './SuppliersPage'
import { TasksPage } from './TasksPage'
import { TeamPage } from './TeamPage'

const pages: Record<ViewId, () => ReactNode> = {
  dashboard: () => <DashboardPage />,
  inbox: () => <InboxPage />,
  calendar: () => <CalendarPage />,
  tasks: () => <TasksPage />,
  requests: () => <RequirementsPage />,
  approvals: () => <ApprovalsPage />,
  crm: () => <CrmPage />,
  customers: () => <CustomersPage />,
  corporate: () => <CustomersPage corporate />,
  quote: () => <QuotePage />,
  orders: () => (
    <SalesStagePage
      title="Órdenes de compra"
      subtitle="Ventas confirmadas y expedientes comerciales"
      from={3}
      to={13}
    />
  ),
  links: () => <PaymentLinksPage />,
  agreements: () => <AgreementsPage />,
  after: () => (
    <SalesStagePage
      title="Posventa y fidelización"
      subtitle="Confirmación de entrega, satisfacción y reactivación"
      from={10}
      to={13}
    />
  ),
  commissions: () => <CommissionsPage />,
  marketing: () => <RequirementsPage area="Marketing" />,
  cronopost: () => <CronopostPage />,
  campaigns: () => <CampaignsPage />,
  products: () => <ProductsPage />,
  catalogUpdates: () => <CatalogUpdatesPage />,
  suppliers: () => <SuppliersPage />,
  purchases: () => (
    <SalesStagePage
      title="Compras y abastecimiento"
      subtitle="Validación, pedidos y facturas de compra"
      from={4}
      to={6}
    />
  ),
  warehouse: () => (
    <SalesStagePage
      title="Bodega e inventario"
      subtitle="Control de recepciones y entregas · stock cero"
      from={8}
      to={10}
    />
  ),
  dispatch: () => (
    <SalesStagePage
      title="Despachos y seguimiento"
      subtitle="Órdenes de despacho, tránsito y entrega"
      from={8}
      to={10}
    />
  ),
  finance: () => <BillingPage mode="finance" />,
  credits: () => <CreditsPage />,
  financialApprovals: () => <FinancialApprovalsPage />,
  receivables: () => <BillingPage mode="receivables" />,
  payables: () => <FinancePage mode="payables" />,
  treasury: () => <FinancePage mode="treasury" />,
  conciliation: () => <BillingPage mode="conciliation" />,
  adjustments: () => <AdjustmentsPage mode="adjustments" />,
  returns: () => <AdjustmentsPage mode="returns" />,
  profit: () => <FinancePage mode="profit" />,
  technology: () => <RequirementsPage area="Tecnología" />,
  ecommerce: () => <EcommercePage />,
  integrations: () => <IntegrationsPage />,
  support: () => <RequirementsPage area="Tecnología" supportOnly />,
  team: () => <TeamPage />,
  documents: () => <DocumentsPage />,
  roles: () => <RolesPage />,
  settings: () => <SettingsPage />,
}

/** Muestra la página de la vista activa. */
export function PageRouter() {
  const { view, canView } = useErp()
  if (!canView(view))
    return <PageTitle title="Pantalla no disponible" subtitle="Tu rol en la demostración no incluye esta pantalla." />
  return pages[view]()
}
