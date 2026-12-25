import { describe, expect, it } from 'vitest';
import { runBalanceAudit } from '../quality/balanceAuditor';

describe('VEYRA: ARSENAL — Strict Anti-Dominance Balance Audit', () => {
  it('proves zero weapons strictly Pareto-dominate any peer in their category (no single best gun)', () => {
    const report = runBalanceAudit();
    expect(report.totalWeapons).toBe(40);
    expect(report.categoriesAudited).toBe(8);
    expect(report.missingProsOrCons).toEqual([]);
    expect(report.dominanceViolations).toEqual([]);
    expect(report.passed).toBe(true);
  });
});
