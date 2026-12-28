import {
  calculateLineTotalCents,
  calculateSubtotalCents,
} from './order-totals';

describe('Order totals', () => {
  it('multiplies the unit price by the quantity', () => {
    expect(calculateLineTotalCents({ unitPriceCents: 1299, quantity: 3 })).toBe(
      3897,
    );
  });

  it('adds up all lines', () => {
    expect(
      calculateSubtotalCents([
        { unitPriceCents: 10, quantity: 1 },
        { unitPriceCents: 20, quantity: 3 },
      ]),
    ).toBe(70);
  });
});
