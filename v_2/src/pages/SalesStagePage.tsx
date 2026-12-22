import { SaleTable } from '../components/shared/SaleTable'
import { Button, Card, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'

interface SalesStagePageProps {
  title: string
  subtitle: string
  from: number
  to: number
}

/** Operaciones del flujo maestro comprendidas entre dos etapas. */
export function SalesStagePage({ title, subtitle, from, to }: SalesStagePageProps) {
  const { db, navigate } = useErp()
  return (
    <>
      <PageTitle title={title} subtitle={subtitle}>
        <Button icon="users" onClick={() => navigate('crm')}>
          Ver CRM
        </Button>
      </PageTitle>
      <Card title="Operaciones registradas">
        <SaleTable sales={db.sales.filter((s) => !s.cancelled && s.stage >= from && s.stage <= to)} showTarget />
      </Card>
    </>
  )
}
