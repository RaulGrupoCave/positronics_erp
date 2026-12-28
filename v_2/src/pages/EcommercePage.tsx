import { GoButton, GoLink } from '../components/shared/Access'
import { ProductTable } from '../components/shared/ProductTable'
import { ReqTable } from '../components/shared/ReqTable'
import { Card, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'

export function EcommercePage() {
  const { db } = useErp()
  return (
    <>
      <PageTitle title="Ecommerce" subtitle="Catálogo electrónico y requerimientos de publicación">
        <GoButton variant="primary" icon="package" to="products">
          Ver catálogo
        </GoButton>
      </PageTitle>
      <Card title="Productos para sincronización">
        <ProductTable products={db.products} />
      </Card>
      <Card
        title="Requerimientos de Ecommerce"
        className="gap"
        action={<GoLink to="technology">Control de Tecnología</GoLink>}
      >
        <ReqTable requests={db.requests.filter((r) => r.to === 'Tecnología' && r.type === 'Ecommerce')} />
      </Card>
    </>
  )
}
