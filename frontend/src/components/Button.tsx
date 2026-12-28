import type { ComponentProps } from 'react';

const variants = {
  primary:
    'min-h-11 rounded-lg bg-ink px-5 text-white hover:bg-graphite aria-disabled:bg-line aria-disabled:text-muted',
  outline:
    'min-h-11 rounded-lg border border-ink bg-white px-4 hover:bg-ink hover:text-white',
  icon: 'grid size-11 shrink-0 place-items-center rounded-lg hover:bg-tile aria-disabled:bg-transparent aria-disabled:text-ink/30',
  round:
    'grid size-11 shrink-0 place-items-center rounded-full border border-line hover:border-ink aria-disabled:border-line aria-disabled:text-ink/30',
  // The invisible edge keeps the touch area as large as the other buttons.
  roundSmall:
    "relative grid size-8 shrink-0 place-items-center rounded-full border border-line after:absolute after:-inset-1.5 after:content-[''] hover:border-ink aria-disabled:border-line aria-disabled:text-ink/30",
  danger:
    'flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-danger hover:bg-tile',
};

interface ButtonProps extends Omit<ComponentProps<'button'>, 'type'> {
  variant?: keyof typeof variants;
}

// Uses aria-disabled because a native disabled button loses keyboard focus when
// it becomes disabled right after being pressed.
export function Button({
  variant = 'primary',
  disabled = false,
  className = '',
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`cursor-pointer text-sm font-medium transition-[background-color,color] aria-disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
