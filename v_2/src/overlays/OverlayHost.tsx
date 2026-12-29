import { Panel } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { overlayGuard } from '../services/permissions'
import type { Overlay } from '../types'
import { AdjustmentDetailPanel } from './AdjustmentDetailPanel'
import { AdjustmentFormPanel } from './AdjustmentFormPanel'
import { AgreementFormPanel } from './AgreementFormPanel'
import { CampaignPanel } from './CampaignPanel'
import { CreditFormPanel } from './CreditFormPanel'
import { CustomerDetailPanel } from './CustomerDetailPanel'
import { CustomerFormPanel } from './CustomerFormPanel'
import { CustomerLinkPanel } from './CustomerLinkPanel'
import { FinanceFormPanel } from './FinanceFormPanel'
import { ImportModal } from './ImportModal'
import { InvoiceFormPanel } from './InvoiceFormPanel'
import { PaymentFormPanel } from './PaymentFormPanel'
import { PasswordPanel } from './PasswordPanel'
import { PaymentLinkPanel } from './PaymentLinkPanel'
import { PostDetailPanel } from './PostDetailPanel'
import { PostNewPanel } from './PostNewPanel'
import { ProductPanel } from './ProductPanel'
import { ProviderPackagePanel } from './ProviderPackagePanel'
import { QuotePreviewPanel } from './QuotePreviewPanel'
import { ReqDetailPanel } from './ReqDetailPanel'
import { ReqNewPanel } from './ReqNewPanel'
import { SaleDetailPanel } from './SaleDetailPanel'
import { SaleNewPanel } from './SaleNewPanel'
import { SupplierPanel } from './SupplierPanel'
import { SupplierRequestPanel } from './SupplierRequestPanel'
import { UserFormPanel } from './UserFormPanel'

function renderOverlay(overlay: Overlay) {
  switch (overlay.type) {
    case 'req-new':
      return <ReqNewPanel />
    case 'req-detail':
      return <ReqDetailPanel id={overlay.id} />
    case 'product':
      return <ProductPanel id={overlay.id} />
    case 'import':
      return <ImportModal />
    case 'supplier':
      return <SupplierPanel name={overlay.name} />
    case 'supplier-request':
      return <SupplierRequestPanel supplier={overlay.supplier} />
    case 'provider-package':
      return <ProviderPackagePanel id={overlay.id} />
    case 'customer-form':
      return <CustomerFormPanel id={overlay.id} prefill={overlay.prefill} back={overlay.back} />
    case 'customer-detail':
      return <CustomerDetailPanel id={overlay.id} />
    case 'customer-link':
      return <CustomerLinkPanel saleId={overlay.saleId} />
    case 'sale-new':
      return <SaleNewPanel customerId={overlay.customerId} draft={overlay.draft} />
    case 'sale-detail':
      return <SaleDetailPanel id={overlay.id} />
    case 'quote-preview':
      return <QuotePreviewPanel id={overlay.id} />
    case 'credit-form':
      return <CreditFormPanel customerId={overlay.customerId} />
    case 'agreement-form':
      return <AgreementFormPanel id={overlay.id} />
    case 'finance-form':
      return <FinanceFormPanel saleId={overlay.saleId} />
    case 'payment-link':
      return <PaymentLinkPanel saleId={overlay.saleId} />
    case 'payment-form':
      return <PaymentFormPanel saleId={overlay.saleId} />
    case 'invoice-form':
      return <InvoiceFormPanel saleId={overlay.saleId} />
    case 'adjustment-form':
      return <AdjustmentFormPanel saleId={overlay.saleId} />
    case 'adjustment-detail':
      return <AdjustmentDetailPanel saleId={overlay.saleId} id={overlay.id} />
    case 'post-new':
      return <PostNewPanel />
    case 'post-detail':
      return <PostDetailPanel id={overlay.id} />
    case 'campaign':
      return <CampaignPanel index={overlay.index} />
    case 'user-form':
      return <UserFormPanel id={overlay.id} />
    case 'password-form':
      return <PasswordPanel />
  }
}

export function OverlayHost() {
  const { overlay, allData, user } = useErp()
  if (!overlay) return null
  const problem = overlayGuard(overlay)(allData, user)
  if (!problem) return renderOverlay(overlay)
  return (
    <Panel title="Sin permiso" subtitle={`${user.name} · ${user.role}`}>
      <p className="callout">{problem}</p>
    </Panel>
  )
}
