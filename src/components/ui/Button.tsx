import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { Icon } from './Icon'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'stage'
type Size = 'md' | 'lg' | 'sm'

const base =
  'group relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[transform,background-color,box-shadow,color,border-color] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50'

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent shadow-[0_8px_24px_-10px_var(--accent)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-10px_var(--accent)]',
  secondary: 'border border-line-strong bg-raised text-ink hover:-translate-y-0.5 hover:border-ink-3 hover:shadow-card',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  danger: 'bg-bad text-white shadow-[0_8px_24px_-10px_var(--bad)] hover:-translate-y-0.5 dark:text-[#1a0508]',
  stage: 'border border-white/15 bg-white/10 text-white backdrop-blur hover:bg-white/20',
}

const sizes: Record<Size, string> = {
  sm: 'min-h-9 px-3.5 text-sm',
  md: 'min-h-11 px-5 text-sm',
  lg: 'min-h-13 px-7 text-base',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra = '') {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: string
  iconRight?: string
  loading?: boolean
  children?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', icon, iconRight, loading, className = '', children, disabled, ...rest },
  ref,
) {
  return (
    <button ref={ref} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
      ) : icon ? (
        <Icon name={icon} className="size-4.5" />
      ) : null}
      {children}
      {iconRight && <Icon name={iconRight} className="size-4.5 transition-transform duration-200 group-hover:translate-x-0.5" />}
    </button>
  )
})

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  iconRight,
  icon,
  className = '',
  children,
  ...rest
}: LinkProps & { variant?: Variant; size?: Size; icon?: string; iconRight?: string }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon && <Icon name={icon} className="size-4.5" />}
      {children}
      {iconRight && <Icon name={iconRight} className="size-4.5 transition-transform duration-200 group-hover:translate-x-0.5" />}
    </Link>
  )
}
