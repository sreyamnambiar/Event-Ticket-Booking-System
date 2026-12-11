import { fromCents, hasValidPrecision, toCents } from '../../src/domain/money';

describe('money helpers', () => {
  it('converts to cents without floating point drift', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it('converts back from cents', () => {
    expect(fromCents(1999)).toBe(19.99);
  });

  it('accepts at most two decimal places', () => {
    expect(hasValidPrecision(10)).toBe(true);
    expect(hasValidPrecision(10.5)).toBe(true);
    expect(hasValidPrecision(10.55)).toBe(true);
    expect(hasValidPrecision(10.555)).toBe(false);
  });
});
