import type { ComponentProps } from 'react';

const variants = {
  primary:
    'min-h-11 rounded-lg bg-ink px-5 text-white hover:bg-graphite aria-disabled:bg-line aria-disabled:text-muted',
  outline:
    'min-h-11 rounded-lg border border-ink bg-white px-4 hover:bg-ink hover:text-white',
  icon: 'grid size-11 shrink-0 place-items-center rounded-lg hover:bg-tile aria-disabled:bg-transparent aria-disabled:text-ink/30',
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
