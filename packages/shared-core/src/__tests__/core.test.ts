import { describe, expect, it } from "vitest";
import {
  buildDailyAuditExceptions,
  calculateCashReconciliation,
  calculateCustomerPayment,
  calculateInventoryVariance,
  calculateNetPayableWeight,
  calculateNetProgramContribution,
  calculateTransactionMath,
  canStartNextOperatingPeriod,
  computePilotKpis,
  detectDuplicatePlates,
  evaluateMarginSpread,
  formatReceiptHtml,
  formatReceiptText,
  generateTransactionNumber,
  normalizeLicensePlate,
  PROHIBITED_MATERIALS,
  SAMPLE_BINS,
  SAMPLE_OPERATING_COSTS,
  SAMPLE_PAYOUT_RATES,
  SAMPLE_RECONCILIATIONS,
  SAMPLE_SHIPMENTS,
  SAMPLE_TRANSACTIONS,
  validateTransactionForPayment,
} from "../index";

describe("RecPOS transaction calculations", () => {
  it("matches the exact example transaction from the program specification", () => {
    // Spec example: Gross 87.5 lb, Bin tare 12.5 lb -> Net 75.0 lb * $0.40/lb = $30.00
    const res = calculateTransactionMath(87.5, 12.5, 0.4);
    expect(res.isValid).toBe(true);
    expect(res.netPayableWeightLb).toBe(75.0);
    expect(res.customerPayment).toBe(30.0);
    expect(res.estimatedCanCountLow).toBe(2400);
    expect(res.estimatedCanCountHigh).toBe(2550);
  });

  it("rejects gross weight less than or equal to bin tare weight", () => {
    expect(calculateNetPayableWeight(12.5, 12.5).isValid).toBe(false);
    expect(calculateNetPayableWeight(10, 12.5).isValid).toBe(false);
    expect(calculateCustomerPayment(0, 0.4)).toBe(0);
  });

  it("rounds fractional cent payouts cleanly", () => {
    expect(calculateCustomerPayment(33.33, 0.43)).toBe(14.33);
  });

  it("normalizes vehicle license plates consistently", () => {
    expect(normalizeLicensePlate(" okb-4821 ")).toBe("OKB4821");
  });
});

describe("Pricing guardrail & financial controls", () => {
  it("flags zero or negative spread per Important Pricing Recommendation", () => {
    const evalZero = evaluateMarginSpread(0.4, 0.4);
    expect(evalZero.status).toBe("NegativeOrZero");
    expect(evalZero.grossSpreadPerLb).toBe(0);

    const evalTight = evaluateMarginSpread(0.45, 0.4, 0.1);
    expect(evalTight.status).toBe("Tight");

    const evalHealthy = evaluateMarginSpread(0.56, 0.4, 0.1);
    expect(evalHealthy.status).toBe("Healthy");
    expect(evalHealthy.grossSpreadPerLb).toBe(0.16);
  });

  it("blocks payment when scale zero, photo, active rate, or active bin is missing", () => {
    const res = validateTransactionForPayment({
      customerName: "Jordan Miller",
      vehicleLicensePlate: "OKB4821",
      selectedBin: SAMPLE_BINS[0],
      activeRate: SAMPLE_PAYOUT_RATES[0],
      scaleZeroConfirmed: false,
      grossWeightLb: 87.5,
      hasScalePhoto: false,
      inspectionStatus: "Accepted",
    });
    expect(res.canIssuePayment).toBe(false);
    expect(res.errors.some((e) => e.includes("scale reads zero"))).toBe(true);
    expect(res.errors.some((e) => e.includes("photograph is mandatory"))).toBe(true);
  });

  it("blocks payment when rate is suspended", () => {
    const suspendedRate = {
      ...SAMPLE_PAYOUT_RATES[0],
      status: "Suspended" as const,
      suspensionReason: "Market price below $0.40/lb",
    };
    const res = validateTransactionForPayment({
      customerName: "Jordan Miller",
      vehicleLicensePlate: "OKB4821",
      selectedBin: SAMPLE_BINS[0],
      activeRate: suspendedRate,
      scaleZeroConfirmed: true,
      grossWeightLb: 87.5,
      hasScalePhoto: true,
      inspectionStatus: "Accepted",
    });
    expect(res.canIssuePayment).toBe(false);
    expect(res.errors[0]).toContain("SUSPENDED");
  });

  it("detects duplicate license plates within the 24-hour window", () => {
    const check = detectDuplicatePlates(
      SAMPLE_TRANSACTIONS,
      "okb-4821",
      new Date("2026-12-08T12:00:00Z"),
      24,
      2
    );
    expect(check.isFlagged).toBe(true);
    expect(check.matchesInWindow).toBe(1);
    expect(check.priorTransactionNumbers).toContain("DUR-20261208-0001");
  });

  it("lists all 9 prohibited materials from specification", () => {
    expect(PROHIBITED_MATERIALS).toHaveLength(9);
  });

  it("generates unique formatted transaction numbers", () => {
    expect(generateTransactionNumber("DUR", new Date("2026-12-08T12:00:00Z"), 7)).toBe(
      "DUR-20261208-0007"
    );
  });
});

describe("Cash reconciliation, audit exceptions & KPIs", () => {
  it("computes cash reconciliation variance accurately", () => {
    const balanced = calculateCashReconciliation({
      beginningKioskCash: 1000,
      cashAddedToKiosk: 200,
      systemTotalCashDispensed: 46.8,
      actualEndingCash: 1153.2,
    });
    expect(balanced.expectedEndingCash).toBe(1153.2);
    expect(balanced.cashVariance).toBe(0);
    expect(balanced.hasDiscrepancy).toBe(false);

    const short = calculateCashReconciliation({
      beginningKioskCash: 1000,
      cashAddedToKiosk: 0,
      systemTotalCashDispensed: 100,
      actualEndingCash: 895,
    });
    expect(short.cashVariance).toBe(-5);
    expect(short.hasDiscrepancy).toBe(true);
  });

  it("blocks next operating period if prior discrepancy lacks supervisor sign-off", () => {
    const openRec = { ...SAMPLE_RECONCILIATIONS[0], shiftStatus: "Open" as const };
    expect(canStartNextOperatingPeriod(openRec).allowed).toBe(false);
    expect(canStartNextOperatingPeriod(SAMPLE_RECONCILIATIONS[0]).allowed).toBe(true);
  });

  it("builds audit exceptions for missing photo, overrides, duplicates, and unsecured material", () => {
    const flaggedTxns = [
      ...SAMPLE_TRANSACTIONS,
      {
        ...SAMPLE_TRANSACTIONS[0],
        id: "TXN-4",
        transactionNumber: "DUR-20261208-0004",
        scalePhotoUrl: undefined,
        movedToSecuredStorage: false,
        hasSupervisorOverride: true,
        finalPayment: 32.0,
      },
    ];
    const exceptions = buildDailyAuditExceptions(flaggedTxns);
    const categories = new Set(exceptions.map((e) => e.category));
    expect(categories.has("MissingScalePhoto")).toBe(true);
    expect(categories.has("UnsecuredMaterial")).toBe(true);
    expect(categories.has("VoidedOrAdjusted")).toBe(true);
    expect(categories.has("DuplicateLicensePlate")).toBe(true);
  });

  it("computes exact Net Program Contribution and inventory variance", () => {
    const inv = calculateInventoryVariance(1000, 900, 95);
    expect(inv.expectedOnHandLb).toBe(100);
    expect(inv.inventoryVarianceLb).toBe(-5);

    const net = calculateNetProgramContribution({
      aluminumSalesRevenue: 571.2,
      customerPayouts: 400,
      transportation: 45,
      incrementalLabor: 95,
      supplies: 18.5,
      equipmentAndTransactionCosts: 12,
    });
    expect(net).toBe(0.7);
  });

  it("computes full 10-KPI pilot report", () => {
    const kpi = computePilotKpis({
      periodLabel: "Dec 2026 Pilot",
      periodType: "monthly",
      transactions: SAMPLE_TRANSACTIONS,
      shipments: SAMPLE_SHIPMENTS,
      operatingCosts: SAMPLE_OPERATING_COSTS,
      reconciliations: SAMPLE_RECONCILIATIONS,
    });
    expect(kpi.poundsPurchased).toBe(117);
    expect(kpi.totalCustomerPayouts).toBe(46.8);
    expect(kpi.rejectedLoadCount).toBe(1);
    expect(kpi.photoComplianceRatePct).toBe(100);
    expect(kpi.salePricePerLb).toBe(0.56);
    expect(kpi.grossMarginPerLb).toBe(0.16);
  });
});

describe("Customer receipt formatting", () => {
  it("renders all 5 mandatory receipt fields in text and HTML", () => {
    const receipt = {
      facilityName: "Durant Recycling Facility",
      transactionNumber: "DUR-20261208-0001",
      transactionDateTime: "2026-12-08T08:35:00Z",
      customerName: "Jordan Miller",
      binNumber: "BIN-001",
      grossWeightLb: 87.5,
      binTareWeightLb: 12.5,
      netPayableWeightLb: 75.0,
      payoutRatePerLb: 0.4,
      totalPayment: 30.0,
      employeeName: "Alex Rivera",
    };
    const txt = formatReceiptText(receipt);
    expect(txt).toContain("DUR-20261208-0001");
    expect(txt).toContain("75.00 lb");
    expect(txt).toContain("$0.40/lb");
    expect(txt).toContain("$30.00");

    const html = formatReceiptHtml(receipt);
    expect(html).toContain("DUR-20261208-0001");
    expect(html).toContain("75.00 lb");
    expect(html).toContain("$30.00");
  });
});
