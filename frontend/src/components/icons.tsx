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

export function BagIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6 shrink-0"
    >
      <path d="M5.2 8.5h13.6l-.9 10a2.2 2.2 0 0 1-2.2 2H8.3a2.2 2.2 0 0 1-2.2-2l-.9-10Z" />
      <path d="M8.6 11.5V7a3.4 3.4 0 0 1 6.8 0v4.5" />
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <Icon>
      <path d="m8 5.5 4.5 4.5L8 14.5" />
    </Icon>
  );
}

export function CheckIcon() {
  return (
    <Icon>
      <path d="m6 10.5 2.75 2.75L14 7.5" />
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
