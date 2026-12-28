import type { ComponentProps } from 'react';

const variants = {
  primary:
    'bg-accent px-4 text-white hover:bg-accent-strong aria-disabled:bg-tile aria-disabled:text-muted',
  secondary:
    'border border-line bg-white px-4 hover:border-ink aria-disabled:border-line aria-disabled:text-muted',
  text: 'underline underline-offset-4 hover:text-accent',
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
      className={`min-h-11 cursor-pointer rounded-md text-sm font-semibold transition-[background-color,border-color] aria-disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
