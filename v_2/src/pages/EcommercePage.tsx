import { ProductTable } from '../components/shared/ProductTable'
import { ReqTable } from '../components/shared/ReqTable'
import { Button, Card, LinkButton, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'

export function EcommercePage() {
  const { db, navigate } = useErp()
  return (
    <>
      <PageTitle title="Ecommerce" subtitle="Catálogo electrónico y requerimientos de publicación">
        <Button variant="primary" icon="package" onClick={() => navigate('products')}>
          Ver catálogo
        </Button>
      </PageTitle>
      <Card title="Productos para sincronización">
        <ProductTable products={db.products} />
      </Card>
      <Card
        title="Requerimientos de Ecommerce"
        className="gap"
        action={<LinkButton onClick={() => navigate('technology')}>Control de Tecnología</LinkButton>}
      >
        <ReqTable requests={db.requests.filter((r) => r.to === 'Tecnología' && r.type === 'Ecommerce')} />
      </Card>
    </>
  )
}
