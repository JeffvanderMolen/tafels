import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Pill({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div
      className="flex items-center gap-1.5 rounded-full bg-black/15 px-4 py-2 text-lg font-semibold text-white"
      aria-label={label}
    >
      {children}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mt-4 rounded-3xl bg-card p-5 shadow-[0_6px_0_rgba(0,0,0,.08)] ${className}`}>{children}</div>
  )
}

/** Grote knop voor het kind, minimaal 64 px hoog. */
export function BigButton({
  variant = 'sun',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'sun' | 'plain' }) {
  const colors =
    variant === 'sun'
      ? 'bg-sun text-navy shadow-[0_7px_0_var(--color-sun-dark)]'
      : 'bg-white text-navy shadow-[0_7px_0_#c9dbe2]'
  return (
    <button
      type="button"
      className={`mt-5 block min-h-16 w-full rounded-[22px] p-5 text-[26px] font-bold transition-transform active:translate-y-1 disabled:cursor-default disabled:opacity-60 ${colors} ${className}`}
      {...props}
    />
  )
}

export function Screen({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[900px] px-5 pt-5 pb-10">{children}</div>
}
