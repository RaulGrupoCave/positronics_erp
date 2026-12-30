import { Button, Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { canSeeDoc } from '../services/permissions'
import { docHref } from '../utils/files'

export function DocumentsPage() {
  const { db, user, printDocument } = useErp()
  return (
    <>
      <PageTitle title="Gestión documental" subtitle="Expedientes acumulados por operación" />
      <Card title="Documentos registrados">
        <DataTable
          heads={['Operación', 'Cliente', 'Documento', 'Tipo', '']}
          rows={db.sales.flatMap((sale) =>
            sale.docs.filter((doc) => canSeeDoc(user, doc)).map((doc, i) => ({
              key: `${sale.id}-${i}`,
              cells: [
                sale.id,
                sale.client,
                doc.name,
                <Flag color={doc.type === 'Automático' ? 'green' : 'blue'}>{doc.type || 'Registro'}</Flag>,
                docHref(doc) ? (
                  <a className="btn small" href={docHref(doc)} download={doc.filename || doc.name}>
                    Descargar
                  </a>
                ) : (
                  <Button variant="small" icon="file" onClick={() => printDocument(sale, doc)}>
                    Ver
                  </Button>
                ),
              ],
            })),
          )}
        />
      </Card>
    </>
  )
}
