import { useErp } from '../../context/ErpContext'

export function Toast() {
  const { toast } = useErp()
  return (
    <div className={toast ? 'toast' : undefined} role="status" aria-live="polite">
      {toast}
    </div>
  )
}
