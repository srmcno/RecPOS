export type UserRole = "employee" | "supervisor" | "manager";

export type RateStatus = "Active" | "Scheduled" | "Suspended" | "Expired";

export type BinConditionStatus = "Active" | "NeedsRecalibration" | "Damaged" | "Retired";

export type InspectionStatus = "Accepted" | "PartialContaminated" | "Rejected";

export type PaymentStatus =
  | "InProgress"
  | "PendingKiosk"
  | "Paid"
  | "Voided"
  | "RejectedNoPay";

export type AdjustmentType =
  | "PaymentOverride"
  | "TareOverride"
  | "RateOverride"
  | "Void";

export type ShiftStatus =
  | "Open"
  | "PendingSupervisorReview"
  | "Reconciled"
  | "DiscrepancyReported";

export type ShipmentStatus = "AwaitingShipment" | "InTransit" | "Settled";

export type OperatingCostCategory =
  | "Transportation"
  | "IncrementalLabor"
  | "Supplies"
  | "Equipment"
  | "TransactionCosts"
  | "Other";

export type ProhibitedMaterialCode =
  | "STEEL_TIN"
  | "FOOD_CANS"
  | "GLASS"
  | "PLASTIC_BOTTLES"
  | "DIRT_ROCKS"
  | "EXCESSIVE_LIQUIDS"
  | "TRASH"
  | "HEAVY_CONTAMINATION"
  | "NON_BEVERAGE_ALUMINUM";

export type KpiPeriodType = "daily" | "weekly" | "monthly" | "pilot90";

export interface FacilityConfig {
  facilityCode: string;
  facilityName: string;
  status: "Active" | "Pilot" | "Inactive";
  duplicatePlateWindowHours: number;
  duplicatePlateThreshold: number;
  maxSingleTransactionLb: number;
  minRecommendedMarginPerLb: number;
}

export interface PayoutRateRecord {
  id: string;
  facilityCode: string;
  payoutRatePerLb: number;
  effectiveDateTime: string;
  endDateTime?: string;
  status: RateStatus;
  suspensionReason?: string;
  buyerName: string;
  buyerQuotePerLb: number;
  buyerQuoteDate: string;
  buyerQuoteReference?: string;
  approvedBy: string;
  createdDateTime: string;
}

export interface ReceivingBinRecord {
  id: string;
  binNumber: string;
  facilityCode: string;
  approvedTareWeightLb: number;
  lastVerifiedDate: string;
  lastVerifiedBy: string;
  nextVerificationDueDate: string;
  conditionStatus: BinConditionStatus;
  notes?: string;
}

export interface BinTareAuditRecord {
  id: string;
  binNumber: string;
  verificationDate: string;
  previousTareWeightLb: number;
  measuredTareWeightLb: number;
  varianceLb: number;
  verifiedBy: string;
  actionTaken: "Confirmed" | "UpdatedTare" | "FlaggedForRepair" | "Retired";
  notes?: string;
}

export interface CanTransactionRecord {
  id?: string;
  transactionNumber: string;
  facilityCode: string;
  arrivalDateTime: string;
  transactionDateTime: string;
  completedDateTime?: string;
  customerName: string;
  vehicleLicensePlate: string;
  employeeId: string;
  employeeName: string;
  binNumber: string;
  inspectionStatus: InspectionStatus;
  magnetCheckCompleted: boolean;
  contaminationCategories: ProhibitedMaterialCode[];
  contaminationNotes?: string;
  scaleZeroConfirmed: boolean;
  grossWeightLb: number;
  binTareWeightLb: number;
  netPayableWeightLb: number;
  payoutRatePerLb: number;
  calculatedPayment: number;
  finalPayment: number;
  scalePhotoUrl?: string;
  scalePhotoDataUrl?: string;
  paymentStatus: PaymentStatus;
  paymentIssuedConfirmedBy?: string;
  paymentIssuedDateTime?: string;
  movedToSecuredStorage: boolean;
  securedStorageTimestamp?: string;
  receiptIssued: boolean;
  hasSupervisorOverride: boolean;
  overrideId?: string;
  duplicatePlateFlag: boolean;
  waitTimeMinutes?: number;
}

export interface TransactionAdjustmentRecord {
  id: string;
  transactionNumber: string;
  adjustmentType: AdjustmentType;
  originalValue: string;
  adjustedValue: string;
  reason: string;
  requestedBy: string;
  authorizedBy: string;
  authorizedDateTime: string;
}

export interface DailyReconciliationRecord {
  id: string;
  facilityCode: string;
  operatingDate: string;
  shiftStatus: ShiftStatus;
  beginningKioskCash: number;
  cashAddedToKiosk: number;
  systemTotalCashDispensed: number;
  expectedEndingCash: number;
  actualEndingCash: number;
  cashVariance: number;
  transactionCount: number;
  rejectedLoadCount: number;
  totalPoundsPurchased: number;
  averagePayoutPerLb: number;
  voidedAdjustedCount: number;
  missingPhotoCount: number;
  duplicatePlateAlertCount: number;
  allMaterialSecuredConfirmed: boolean;
  discrepancyNotes?: string;
  discrepancyReportedTo?: string;
  employeeSignedBy?: string;
  employeeSignedAt?: string;
  supervisorSignedBy?: string;
  supervisorSignedAt?: string;
}

export interface AluminumShipmentRecord {
  id: string;
  facilityCode: string;
  shipmentDate: string;
  buyerName: string;
  shippedWeightLb: number;
  salePricePerLb: number;
  grossSalesRevenue: number;
  haulingCost: number;
  scaleTicketReference?: string;
  lotStatus: ShipmentStatus;
  notes?: string;
}

export interface OperatingCostRecord {
  id: string;
  facilityCode: string;
  periodMonth: string; // YYYY-MM
  category: OperatingCostCategory;
  amount: number;
  vendorOrDescription: string;
  recordedBy: string;
}

export interface CustomerQueueEntry {
  id: string;
  customerName: string;
  vehicleLicensePlate: string;
  checkedInAt: string;
  privacyAcknowledged: boolean;
  status: "Waiting" | "AtScale" | "Completed" | "Cancelled";
}

export interface AuditExceptionItem {
  id: string;
  transactionNumber: string;
  category:
    | "MissingScalePhoto"
    | "VoidedOrAdjusted"
    | "DuplicateLicensePlate"
    | "UnusualWeight"
    | "UnsecuredMaterial";
  severity: "Critical" | "Warning";
  summary: string;
  customerName: string;
  vehicleLicensePlate: string;
  transactionDateTime: string;
  amount: number;
  resolved?: boolean;
  resolutionNote?: string;
}

export interface ReceiptData {
  facilityName: string;
  transactionNumber: string;
  transactionDateTime: string;
  customerName: string;
  binNumber: string;
  grossWeightLb: number;
  binTareWeightLb: number;
  netPayableWeightLb: number;
  payoutRatePerLb: number;
  totalPayment: number;
  employeeName: string;
  hasSupervisorOverride?: boolean;
}

export interface PilotKpiReport {
  periodLabel: string;
  periodType: KpiPeriodType;
  transactionCount: number;
  paidCustomerCount: number;
  rejectedLoadCount: number;
  contaminatedLoadCount: number;
  poundsPurchased: number;
  totalCustomerPayouts: number;
  averagePoundsPerTransaction: number;
  purchaseCostPerLb: number;
  poundsShipped: number;
  inventoryAwaitingShipmentLb: number;
  aluminumSalesRevenue: number;
  salePricePerLb: number;
  grossMarginPerLb: number;
  transportationCost: number;
  transportationCostPerLb: number;
  incrementalLaborCost: number;
  laborCostPerLb: number;
  suppliesCost: number;
  equipmentAndTransactionCosts: number;
  contaminationRatePct: number;
  totalCashVariance: number;
  inventoryVarianceLb: number;
  netProgramContribution: number;
  averageWaitTimeMinutes: number;
  photoComplianceRatePct: number;
  duplicatePlateFlagCount: number;
}

export interface PcfHostAction<T = unknown> {
  actionId: string;
  actionType: string;
  timestamp: string;
  payload: T;
}
