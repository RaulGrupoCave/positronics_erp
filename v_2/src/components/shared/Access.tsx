import type { ComponentProps } from 'react'
import { useErp } from '../../context/ErpContext'
import { overlayGuard } from '../../services/permissions'
import type { Overlay, ViewId } from '../../types'
import { Button, LinkButton } from '../ui'

/** Botón que abre un panel; no se muestra si el usuario no tiene permiso. */
export function OpenButton({ overlay, ...button }: { overlay: Overlay } & ComponentProps<typeof Button>) {
  const { can, openOverlay } = useErp()
  return can(overlayGuard(overlay)) ? <Button {...button} onClick={() => openOverlay(overlay)} /> : null
}

/** Botón que lleva a otra pantalla; no se muestra si el usuario no puede abrirla. */
export function GoButton({ to, ...button }: { to: ViewId } & ComponentProps<typeof Button>) {
  const { canView, navigate } = useErp()
  return canView(to) ? <Button {...button} onClick={() => navigate(to)} /> : null
}

export function GoLink({ to, ...link }: { to: ViewId } & ComponentProps<typeof LinkButton>) {
  const { canView, navigate } = useErp()
  return canView(to) ? <LinkButton {...link} onClick={() => navigate(to)} /> : null
}
