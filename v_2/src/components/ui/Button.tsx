import type { ComponentProps } from 'react'
import type { IconName } from '../../data/iconPaths'
import { Icon } from './Icon'

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'small' | 'danger' | 'wide'
  icon?: IconName
}

export function Button({ variant, icon, type = 'button', children, ...rest }: ButtonProps) {
  return (
    <button type={type} className={variant ? `btn ${variant}` : 'btn'} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

export function LinkButton(props: ComponentProps<'button'>) {
  return <button type="button" className="link" {...props} />
}
