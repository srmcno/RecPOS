import {
  AluminumShipmentRecord,
  CanTransactionRecord,
  DailyReconciliationRecord,
  KpiPeriodType,
  OperatingCostRecord,
  PilotKpiReport,
} from "./types";

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundWeight(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function normalizeLicensePlate(raw: string): string {
  return (raw || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export interface NetWeightResult {
  netWeightLb: number;
  isValid: boolean;
  error?: string;
}

/**
 * Net payable weight = Gross scale weight - Bin tare weight
 */
export function calculateNetPayableWeight(
  grossWeightLb: number,
  binTareWeightLb: number
): NetWeightResult {
  if (!Number.isFinite(grossWeightLb) || grossWeightLb <= 0) {
    return { netWeightLb: 0, isValid: false, error: "Gross weight must be greater than 0 lb." };
  }
  if (!Number.isFinite(binTareWeightLb) || binTareWeightLb < 0) {
    return { netWeightLb: 0, isValid: false, error: "Bin tare weight cannot be negative." };
  }
  const rawNet = roundWeight(grossWeightLb - binTareWeightLb);
  if (rawNet <= 0) {
    return {
      netWeightLb: 0,
      isValid: false,
      error: `Gross weight (${grossWeightLb} lb) must exceed bin tare weight (${binTareWeightLb} lb).`,
    };
  }
  return { netWeightLb: rawNet, isValid: true };
}

/**
 * Customer payment = Net payable weight * Current payout rate
 */
export function calculateCustomerPayment(
  netWeightLb: number,
  payoutRatePerLb: number
): number {
  if (!Number.isFinite(netWeightLb) || netWeightLb <= 0) return 0;
  if (!Number.isFinite(payoutRatePerLb) || payoutRatePerLb < 0) return 0;
  return roundCurrency(netWeightLb * payoutRatePerLb);
}

export interface TransactionMathResult {
  grossWeightLb: number;
  binTareWeightLb: number;
  netPayableWeightLb: number;
  payoutRatePerLb: number;
  customerPayment: number;
  estimatedCanCountLow: number;
  estimatedCanCountHigh: number;
  isValid: boolean;
  error?: string;
}

/**
 * Full transaction calculation including approximate can count (32-34 cans/lb per spec).
 */
export function calculateTransactionMath(
  grossWeightLb: number,
  binTareWeightLb: number,
  payoutRatePerLb: number
): TransactionMathResult {
  const netResult = calculateNetPayableWeight(grossWeightLb, binTareWeightLb);
  const payment = netResult.isValid
    ? calculateCustomerPayment(netResult.netWeightLb, payoutRatePerLb)
    : 0;
  return {
    grossWeightLb: roundWeight(grossWeightLb),
    binTareWeightLb: roundWeight(binTareWeightLb),
    netPayableWeightLb: netResult.netWeightLb,
    payoutRatePerLb: roundCurrency(payoutRatePerLb),
    customerPayment: payment,
    estimatedCanCountLow: Math.round(netResult.netWeightLb * 32),
    estimatedCanCountHigh: Math.round(netResult.netWeightLb * 34),
    isValid: netResult.isValid,
    error: netResult.error,
  };
}

export interface MarginEvaluation {
  buyerQuotePerLb: number;
  proposedPayoutPerLb: number;
  grossSpreadPerLb: number;
  grossMarginPct: number;
  status: "Healthy" | "Tight" | "NegativeOrZero";
  recommendation: string;
}

/**
 * Evaluates proposed payout rate against confirmed downstream buyer quote
 * per the specification's Important Pricing Recommendation.
 */
export function evaluateMarginSpread(
  buyerQuotePerLb: number,
  proposedPayoutPerLb: number,
  minRecommendedSpreadPerLb = 0.1
): MarginEvaluation {
  const spread = roundCurrency(buyerQuotePerLb - proposedPayoutPerLb);
  const pct = buyerQuotePerLb > 0 ? roundWeight((spread / buyerQuotePerLb) * 100) : 0;

  if (spread <= 0) {
    return {
      buyerQuotePerLb: roundCurrency(buyerQuotePerLb),
      proposedPayoutPerLb: roundCurrency(proposedPayoutPerLb),
      grossSpreadPerLb: spread,
      grossMarginPct: pct,
      status: "NegativeOrZero",
      recommendation:
        "Proposed payout equals or exceeds confirmed buyer resale price. Lower the pilot rate or suspend purchasing until a stronger downstream quote is secured.",
    };
  }
  if (spread < minRecommendedSpreadPerLb) {
    return {
      buyerQuotePerLb: roundCurrency(buyerQuotePerLb),
      proposedPayoutPerLb: roundCurrency(proposedPayoutPerLb),
      grossSpreadPerLb: spread,
      grossMarginPct: pct,
      status: "Tight",
      recommendation: `Gross spread ($${spread.toFixed(2)}/lb) is below target ($${minRecommendedSpreadPerLb.toFixed(2)}/lb) and may not cover hauling, labor, and supplies.`,
    };
  }
  return {
    buyerQuotePerLb: roundCurrency(buyerQuotePerLb),
    proposedPayoutPerLb: roundCurrency(proposedPayoutPerLb),
    grossSpreadPerLb: spread,
    grossMarginPct: pct,
    status: "Healthy",
    recommendation: `Gross spread ($${spread.toFixed(2)}/lb, ${pct.toFixed(1)}%) provides operating margin coverage.`,
  };
}

export interface CashReconciliationMath {
  expectedEndingCash: number;
  cashVariance: number;
  hasDiscrepancy: boolean;
}

export function calculateCashReconciliation(input: {
  beginningKioskCash: number;
  cashAddedToKiosk: number;
  systemTotalCashDispensed: number;
  actualEndingCash: number;
}): CashReconciliationMath {
  const expectedEndingCash = roundCurrency(
    input.beginningKioskCash + input.cashAddedToKiosk - input.systemTotalCashDispensed
  );
  const cashVariance = roundCurrency(input.actualEndingCash - expectedEndingCash);
  return {
    expectedEndingCash,
    cashVariance,
    hasDiscrepancy: Math.abs(cashVariance) >= 0.01,
  };
}

export interface InventoryVarianceResult {
  expectedOnHandLb: number;
  actualOnHandLb: number;
  inventoryVarianceLb: number;
  variancePct: number;
}

/**
 * Inventory variance compares purchased weight against shipped + physically on-hand weight.
 * Negative variance indicates shrinkage/unaccounted weight.
 */
export function calculateInventoryVariance(
  purchasedLb: number,
  shippedLb: number,
  actualOnHandLb: number
): InventoryVarianceResult {
  const expectedOnHandLb = roundWeight(purchasedLb - shippedLb);
  const inventoryVarianceLb = roundWeight(actualOnHandLb - expectedOnHandLb);
  const variancePct =
    purchasedLb > 0 ? roundWeight((inventoryVarianceLb / purchasedLb) * 100) : 0;
  return {
    expectedOnHandLb,
    actualOnHandLb: roundWeight(actualOnHandLb),
    inventoryVarianceLb,
    variancePct,
  };
}

export interface NetContributionInput {
  aluminumSalesRevenue: number;
  customerPayouts: number;
  transportation: number;
  incrementalLabor: number;
  supplies: number;
  equipmentAndTransactionCosts: number;
}

/**
 * Exact formula from specification:
 * Net program contribution = Aluminum sales revenue - customer payouts - transportation - incremental labor - supplies - equipment and transaction costs
 */
export function calculateNetProgramContribution(input: NetContributionInput): number {
  return roundCurrency(
    input.aluminumSalesRevenue -
      input.customerPayouts -
      input.transportation -
      input.incrementalLabor -
      input.supplies -
      input.equipmentAndTransactionCosts
  );
}

export function computePilotKpis(params: {
  periodLabel: string;
  periodType: KpiPeriodType;
  transactions: CanTransactionRecord[];
  shipments: AluminumShipmentRecord[];
  operatingCosts: OperatingCostRecord[];
  reconciliations: DailyReconciliationRecord[];
  physicalOnHandInventoryLb?: number;
}): PilotKpiReport {
  const {
    periodLabel,
    periodType,
    transactions,
    shipments,
    operatingCosts,
    reconciliations,
    physicalOnHandInventoryLb,
  } = params;

  const paidTxns = transactions.filter((t) => t.paymentStatus === "Paid");
  const rejectedTxns = transactions.filter(
    (t) => t.inspectionStatus === "Rejected" || t.paymentStatus === "RejectedNoPay"
  );
  const contaminatedTxns = transactions.filter(
    (t) =>
      t.inspectionStatus === "Rejected" ||
      t.inspectionStatus === "PartialContaminated" ||
      (t.contaminationCategories && t.contaminationCategories.length > 0)
  );

  const poundsPurchased = roundWeight(
    paidTxns.reduce((sum, t) => sum + (t.netPayableWeightLb || 0), 0)
  );
  const totalCustomerPayouts = roundCurrency(
    paidTxns.reduce((sum, t) => sum + (t.finalPayment || 0), 0)
  );

  const averagePoundsPerTransaction =
    paidTxns.length > 0 ? roundWeight(poundsPurchased / paidTxns.length) : 0;
  const purchaseCostPerLb =
    poundsPurchased > 0 ? roundCurrency(totalCustomerPayouts / poundsPurchased) : 0;

  const settledOrInTransit = shipments.filter((s) => s.lotStatus !== "AwaitingShipment");
  const poundsShipped = roundWeight(
    settledOrInTransit.reduce((sum, s) => sum + (s.shippedWeightLb || 0), 0)
  );
  const aluminumSalesRevenue = roundCurrency(
    settledOrInTransit.reduce((sum, s) => sum + (s.grossSalesRevenue || 0), 0)
  );
  const salePricePerLb =
    poundsShipped > 0 ? roundCurrency(aluminumSalesRevenue / poundsShipped) : 0;
  const grossMarginPerLb = roundCurrency(salePricePerLb - purchaseCostPerLb);

  const shipmentHauling = settledOrInTransit.reduce((sum, s) => sum + (s.haulingCost || 0), 0);
  const ledgerTransport = operatingCosts
    .filter((c) => c.category === "Transportation")
    .reduce((sum, c) => sum + c.amount, 0);
  const transportationCost = roundCurrency(shipmentHauling + ledgerTransport);

  const incrementalLaborCost = roundCurrency(
    operatingCosts
      .filter((c) => c.category === "IncrementalLabor")
      .reduce((sum, c) => sum + c.amount, 0)
  );
  const suppliesCost = roundCurrency(
    operatingCosts
      .filter((c) => c.category === "Supplies")
      .reduce((sum, c) => sum + c.amount, 0)
  );
  const equipmentAndTransactionCosts = roundCurrency(
    operatingCosts
      .filter(
        (c) =>
          c.category === "Equipment" ||
          c.category === "TransactionCosts" ||
          c.category === "Other"
      )
      .reduce((sum, c) => sum + c.amount, 0)
  );

  const denominatorLb = poundsPurchased > 0 ? poundsPurchased : 1;
  const transportationCostPerLb =
    poundsPurchased > 0 ? roundCurrency(transportationCost / denominatorLb) : 0;
  const laborCostPerLb =
    poundsPurchased > 0 ? roundCurrency(incrementalLaborCost / denominatorLb) : 0;

  const contaminationRatePct =
    transactions.length > 0
      ? roundWeight((contaminatedTxns.length / transactions.length) * 100)
      : 0;

  const totalCashVariance = roundCurrency(
    reconciliations.reduce((sum, r) => sum + (r.cashVariance || 0), 0)
  );

  const expectedAwaiting = Math.max(0, roundWeight(poundsPurchased - poundsShipped));
  const inventoryAwaitingShipmentLb =
    physicalOnHandInventoryLb !== undefined
      ? roundWeight(physicalOnHandInventoryLb)
      : expectedAwaiting;
  const inventoryVarianceLb =
    physicalOnHandInventoryLb !== undefined
      ? calculateInventoryVariance(poundsPurchased, poundsShipped, physicalOnHandInventoryLb)
          .inventoryVarianceLb
      : 0;

  const netProgramContribution = calculateNetProgramContribution({
    aluminumSalesRevenue,
    customerPayouts: totalCustomerPayouts,
    transportation: transportationCost,
    incrementalLabor: incrementalLaborCost,
    supplies: suppliesCost,
    equipmentAndTransactionCosts,
  });

  const waitTimes = transactions
    .map((t) => t.waitTimeMinutes)
    .filter((m): m is number => typeof m === "number" && Number.isFinite(m) && m >= 0);
  const averageWaitTimeMinutes =
    waitTimes.length > 0
      ? roundWeight(waitTimes.reduce((s, m) => s + m, 0) / waitTimes.length)
      : 0;

  const paidWithPhoto = paidTxns.filter(
    (t) => Boolean(t.scalePhotoUrl || t.scalePhotoDataUrl)
  ).length;
  const photoComplianceRatePct =
    paidTxns.length > 0 ? roundWeight((paidWithPhoto / paidTxns.length) * 100) : 100;

  const duplicatePlateFlagCount = transactions.filter((t) => t.duplicatePlateFlag).length;

  return {
    periodLabel,
    periodType,
    transactionCount: transactions.length,
    paidCustomerCount: paidTxns.length,
    rejectedLoadCount: rejectedTxns.length,
    contaminatedLoadCount: contaminatedTxns.length,
    poundsPurchased,
    totalCustomerPayouts,
    averagePoundsPerTransaction,
    purchaseCostPerLb,
    poundsShipped,
    inventoryAwaitingShipmentLb,
    aluminumSalesRevenue,
    salePricePerLb,
    grossMarginPerLb,
    transportationCost,
    transportationCostPerLb,
    incrementalLaborCost,
    laborCostPerLb,
    suppliesCost,
    equipmentAndTransactionCosts,
    contaminationRatePct,
    totalCashVariance,
    inventoryVarianceLb,
    netProgramContribution,
    averageWaitTimeMinutes,
    photoComplianceRatePct,
    duplicatePlateFlagCount,
  };
}
