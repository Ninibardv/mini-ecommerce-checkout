import { ChevronIcon } from './icons';

const steps = ['Cart', 'Checkout', 'Confirmation'] as const;

interface CheckoutStepsProps {
  current: (typeof steps)[number];
}

export function CheckoutSteps({ current }: CheckoutStepsProps) {
  return (
    <ol
      aria-label="Order steps"
      className="flex items-center justify-center gap-2 text-sm sm:gap-4 sm:text-base"
    >
      {steps.map((step, index) => {
        const isCurrent = step === current;
        return (
          <li
            key={step}
            aria-current={isCurrent ? 'step' : undefined}
            className={`flex items-center gap-2.5 ${isCurrent ? 'font-medium' : 'text-muted'}`}
          >
            {index > 0 && <ChevronIcon />}
            <span
              aria-hidden="true"
              className={`size-6 rounded-full border-[1.5px] max-sm:hidden ${isCurrent ? 'border-ink' : 'border-line'}`}
            />
            {step}
          </li>
        );
      })}
    </ol>
  );
}
