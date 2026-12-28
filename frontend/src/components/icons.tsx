import type { ReactNode } from 'react';

interface IconProps {
  children: ReactNode;
}

function Icon({ children }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      className="size-5 shrink-0"
    >
      {children}
    </svg>
  );
}

export function BasketIcon() {
  return (
    <Icon>
      <path
        d="M2.75 8h14.5M4 8l1.2 7.6a1.5 1.5 0 0 0 1.5 1.25h6.6a1.5 1.5 0 0 0 1.5-1.25L16 8M6 8l2.75-5M14 8l-2.75-5M8 11v2.75M12 11v2.75"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function PlusIcon() {
  return (
    <Icon>
      <path d="M10 5v10M5 10h10" />
    </Icon>
  );
}

export function MinusIcon() {
  return (
    <Icon>
      <path d="M5 10h10" />
    </Icon>
  );
}

export function CloseIcon() {
  return (
    <Icon>
      <path d="m6 6 8 8M14 6l-8 8" />
    </Icon>
  );
}

export function WarningIcon() {
  return (
    <Icon>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 6.5v4.25M10 13.4v.1" />
    </Icon>
  );
}
