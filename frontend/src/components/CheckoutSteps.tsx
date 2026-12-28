import { CheckIcon, ChevronIcon } from './icons';

const steps = ['Cart', 'Checkout', 'Confirmation'] as const;

export type CheckoutStep = (typeof steps)[number];

interface CheckoutStepsProps {
  current: CheckoutStep;
}

export function CheckoutSteps({ current }: CheckoutStepsProps) {
  const currentIndex = steps.indexOf(current);

  return (
    <ol
      aria-label="Order steps"
      className="flex items-center justify-center gap-2 text-sm sm:gap-4 sm:text-base"
    >
      {steps.map((step, index) => {
        const isCurrent = index === currentIndex;
        const isDone = index < currentIndex;
        return (
          <li
            key={step}
            aria-current={isCurrent ? 'step' : undefined}
            className={`flex items-center gap-2.5 ${isCurrent ? 'font-medium' : isDone ? '' : 'text-muted'}`}
          >
            {index > 0 && <ChevronIcon />}
            <span
              aria-hidden="true"
              className={`grid size-6 place-items-center rounded-full border-[1.5px] max-sm:hidden ${isDone ? 'border-ink bg-ink text-white' : isCurrent ? 'border-ink' : 'border-line'}`}
            >
              {isDone && <CheckIcon />}
            </span>
            {step}
            {isDone && <span className="sr-only"> completed</span>}
          </li>
        );
      })}
    </ol>
  );
}
