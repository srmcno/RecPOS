import {
  AuditExceptionItem,
  CanTransactionRecord,
  DailyReconciliationRecord,
  PayoutRateRecord,
  ProhibitedMaterialCode,
  ReceivingBinRecord,
} from "./types";
import { normalizeLicensePlate } from "./calculations";

export interface ProhibitedMaterialItem {
  code: ProhibitedMaterialCode;
  label: string;
  guidance: string;
  useMagnet?: boolean;
}

export const PROHIBITED_MATERIALS: ProhibitedMaterialItem[] = [
  {
    code: "STEEL_TIN",
    label: "Steel or tin cans",
    guidance: "Use inspection magnet to detect ferrous/steel cans before weighing.",
    useMagnet: true,
  },
  {
    code: "FOOD_CANS",
    label: "Food cans",
    guidance: "Only beverage cans are eligible; reject soup, pet food, and pantry cans.",
  },
  {
    code: "GLASS",
    label: "Glass",
    guidance: "Safety hazard — reject glass bottles or shards before transfer.",
  },
  {
    code: "PLASTIC_BOTTLES",
    label: "Plastic bottles",
    guidance: "Direct to standard plastic recycling drop-off (no cash payout).",
  },
  {
    code: "DIRT_ROCKS",
    label: "Dirt, rocks, or weighting materials",
    guidance: "Watch for sand, gravel, or weighted cans during bin transfer.",
  },
  {
    code: "EXCESSIVE_LIQUIDS",
    label: "Excessive liquids",
    guidance: "Cans must be drained prior to weighing.",
  },
  {
    code: "TRASH",
    label: "Trash",
    guidance: "Remove or reject bags mixed with municipal refuse.",
  },
  {
    code: "HEAVY_CONTAMINATION",
    label: "Heavily contaminated material",
    guidance: "Reject loads with severe grease, oil, or non-recyclable residue.",
  },
  {
    code: "NON_BEVERAGE_ALUMINUM",
    label: "Non-beverage aluminum products",
    guidance: "Reject aluminum siding, foil, cookware, auto parts, and scrap extrusions.",
  },
];

export function generateTransactionNumber(
  facilityCode: string,
  date: Date,
  sequenceNumber: number
): string {
  const code = (facilityCode || "DUR").trim().toUpperCase().slice(0, 6);
  const yyyy = date.getFullYear().toString();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const seq = String(Math.max(1, Math.floor(sequenceNumber))).padStart(4, "0");
  return `${code}-${yyyy}${mm}${dd}-${seq}`;
}

export interface DuplicatePlateCheckResult {
  normalizedPlate: string;
  matchesInWindow: number;
  isFlagged: boolean;
  priorTransactionNumbers: string[];
  warningMessage?: string;
}

/**
 * Flags repeat vehicle license plates within a configurable time window to help detect
 * unusual activity or re-presentation of material already belonging to the facility.
 */
export function detectDuplicatePlates(
  recentTransactions: CanTransactionRecord[],
  rawPlate: string,
  referenceDate: Date = new Date(),
  windowHours = 24,
  thresholdCount = 2
): DuplicatePlateCheckResult {
  const normalizedPlate = normalizeLicensePlate(rawPlate);
  if (!normalizedPlate) {
    return {
      normalizedPlate: "",
      matchesInWindow: 0,
      isFlagged: false,
      priorTransactionNumbers: [],
    };
  }

  const cutoffMs = referenceDate.getTime() - windowHours * 60 * 60 * 1000;
  const matches = recentTransactions.filter((t) => {
    if (t.paymentStatus === "Voided") return false;
    const plate = normalizeLicensePlate(t.vehicleLicensePlate);
    if (plate !== normalizedPlate) return false;
    const txnMs = new Date(t.transactionDateTime).getTime();
    return Number.isFinite(txnMs) && txnMs >= cutoffMs;
  });

  const isFlagged = matches.length >= thresholdCount - 1 && matches.length > 0;
  return {
    normalizedPlate,
    matchesInWindow: matches.length,
    isFlagged,
    priorTransactionNumbers: matches.map((m) => m.transactionNumber),
    warningMessage: isFlagged
      ? `License plate ${normalizedPlate} already appeared ${matches.length} time(s) in the last ${windowHours}h (${matches
          .map((m) => m.transactionNumber)
          .join(", ")}). Verify material origin.`
      : undefined,
  };
}

export interface TransactionValidationResult {
  canIssuePayment: boolean;
  errors: string[];
  warnings: string[];
}

export function validateTransactionForPayment(params: {
  customerName: string;
  vehicleLicensePlate: string;
  selectedBin?: ReceivingBinRecord;
  activeRate?: PayoutRateRecord;
  scaleZeroConfirmed: boolean;
  grossWeightLb: number;
  hasScalePhoto: boolean;
  inspectionStatus: CanTransactionRecord["inspectionStatus"];
  duplicatePlateFlag?: boolean;
  maxSingleTransactionLb?: number;
}): TransactionValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!params.activeRate || params.activeRate.status !== "Active") {
    errors.push(
      params.activeRate?.status === "Suspended"
        ? `Purchasing is currently SUSPENDED: ${params.activeRate.suspensionReason || "Management hold"}.`
        : "No active payout rate is configured."
    );
  }
  if (!params.customerName.trim()) {
    errors.push("Customer name is required.");
  }
  if (!normalizeLicensePlate(params.vehicleLicensePlate)) {
    errors.push("Vehicle license plate number is required.");
  }
  if (!params.selectedBin) {
    errors.push("An approved receiving bin must be selected.");
  } else if (params.selectedBin.conditionStatus !== "Active") {
    errors.push(
      `Receiving bin ${params.selectedBin.binNumber} is marked ${params.selectedBin.conditionStatus} and cannot be used.`
    );
  }
  if (params.inspectionStatus === "Rejected") {
    errors.push("Rejected material cannot proceed to cash payment. Log as Rejected Load instead.");
  }
  if (!params.scaleZeroConfirmed) {
    errors.push("Confirm that the platform scale reads zero before weighing.");
  }
  if (!Number.isFinite(params.grossWeightLb) || params.grossWeightLb <= 0) {
    errors.push("Enter a valid gross scale weight in pounds.");
  } else if (
    params.selectedBin &&
    params.grossWeightLb <= params.selectedBin.approvedTareWeightLb
  ) {
    errors.push(
      `Gross weight (${params.grossWeightLb} lb) must be greater than bin tare weight (${params.selectedBin.approvedTareWeightLb} lb).`
    );
  }
  if (!params.hasScalePhoto) {
    errors.push("A scale-weight photograph is mandatory before issuing payment.");
  }

  if (params.duplicatePlateFlag) {
    warnings.push("Duplicate license plate detected within the monitoring window.");
  }
  const maxLb = params.maxSingleTransactionLb ?? 300;
  if (
    params.selectedBin &&
    params.grossWeightLb - params.selectedBin.approvedTareWeightLb > maxLb
  ) {
    warnings.push(
      `Net weight exceeds single-transaction review threshold (${maxLb} lb). Supervisor verification recommended.`
    );
  }

  return {
    canIssuePayment: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Generates the end-of-day audit exception queue covering every compliance item
 * listed under Daily Reconciliation in the specification.
 */
export function buildDailyAuditExceptions(
  transactions: CanTransactionRecord[],
  maxSingleTransactionLb = 300
): AuditExceptionItem[] {
  const exceptions: AuditExceptionItem[] = [];
  const plateCounts = new Map<string, CanTransactionRecord[]>();

  for (const txn of transactions) {
    if (txn.paymentStatus !== "Voided") {
      const plate = normalizeLicensePlate(txn.vehicleLicensePlate);
      if (plate) {
        const list = plateCounts.get(plate) || [];
        list.push(txn);
        plateCounts.set(plate, list);
      }
    }

    if (txn.paymentStatus === "Paid" && !txn.scalePhotoUrl && !txn.scalePhotoDataUrl) {
      exceptions.push({
        id: `${txn.transactionNumber}-missing-photo`,
        transactionNumber: txn.transactionNumber,
        category: "MissingScalePhoto",
        severity: "Critical",
        summary: "Paid transaction is missing mandatory scale-weight photograph.",
        customerName: txn.customerName,
        vehicleLicensePlate: txn.vehicleLicensePlate,
        transactionDateTime: txn.transactionDateTime,
        amount: txn.finalPayment,
      });
    }

    if (txn.paymentStatus === "Voided" || txn.hasSupervisorOverride) {
      exceptions.push({
        id: `${txn.transactionNumber}-override-void`,
        transactionNumber: txn.transactionNumber,
        category: "VoidedOrAdjusted",
        severity: "Warning",
        summary:
          txn.paymentStatus === "Voided"
            ? "Transaction was voided."
            : `Supervisor payment override applied (Calculated $${txn.calculatedPayment.toFixed(2)} vs Final $${txn.finalPayment.toFixed(2)}).`,
        customerName: txn.customerName,
        vehicleLicensePlate: txn.vehicleLicensePlate,
        transactionDateTime: txn.transactionDateTime,
        amount: txn.finalPayment,
      });
    }

    if (txn.paymentStatus === "Paid" && !txn.movedToSecuredStorage) {
      exceptions.push({
        id: `${txn.transactionNumber}-unsecured`,
        transactionNumber: txn.transactionNumber,
        category: "UnsecuredMaterial",
        severity: "Critical",
        summary: "Purchased aluminum not yet confirmed in secured storage.",
        customerName: txn.customerName,
        vehicleLicensePlate: txn.vehicleLicensePlate,
        transactionDateTime: txn.transactionDateTime,
        amount: txn.finalPayment,
      });
    }

    if (txn.paymentStatus === "Paid" && txn.netPayableWeightLb > maxSingleTransactionLb) {
      exceptions.push({
        id: `${txn.transactionNumber}-high-weight`,
        transactionNumber: txn.transactionNumber,
        category: "UnusualWeight",
        severity: "Warning",
        summary: `High-volume transaction (${txn.netPayableWeightLb.toFixed(1)} lb exceeds ${maxSingleTransactionLb} lb review threshold).`,
        customerName: txn.customerName,
        vehicleLicensePlate: txn.vehicleLicensePlate,
        transactionDateTime: txn.transactionDateTime,
        amount: txn.finalPayment,
      });
    }
  }

  for (const [plate, plateTxns] of plateCounts.entries()) {
    if (plateTxns.length > 1) {
      const totalLb = plateTxns.reduce((s, t) => s + t.netPayableWeightLb, 0);
      const totalPay = plateTxns.reduce((s, t) => s + t.finalPayment, 0);
      const latest = plateTxns[plateTxns.length - 1];
      exceptions.push({
        id: `dup-plate-${plate}`,
        transactionNumber: plateTxns.map((t) => t.transactionNumber).join(", "),
        category: "DuplicateLicensePlate",
        severity: "Warning",
        summary: `Plate ${plate} recorded ${plateTxns.length} transactions today (${totalLb.toFixed(1)} lb total).`,
        customerName: latest.customerName,
        vehicleLicensePlate: plate,
        transactionDateTime: latest.transactionDateTime,
        amount: totalPay,
      });
    }
  }

  return exceptions;
}

/**
 * Enforces the spec rule: "Any discrepancy should be documented and reported
 * before the next purchasing period begins."
 */
export function canStartNextOperatingPeriod(
  latestReconciliation?: DailyReconciliationRecord
): { allowed: boolean; reason?: string } {
  if (!latestReconciliation) {
    return { allowed: true };
  }
  if (latestReconciliation.shiftStatus === "Reconciled") {
    return { allowed: true };
  }
  if (
    latestReconciliation.shiftStatus === "DiscrepancyReported" &&
    Boolean(latestReconciliation.discrepancyNotes?.trim()) &&
    Boolean(latestReconciliation.supervisorSignedBy?.trim())
  ) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: `Prior operating day (${latestReconciliation.operatingDate}) is in status '${latestReconciliation.shiftStatus}'. Supervisor sign-off and discrepancy documentation are required before opening a new purchasing period.`,
  };
}
