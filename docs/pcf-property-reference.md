# RecPOS PCF Control Property & Binding Reference

Auto-generated from each control's `ControlManifest.Input.xml` for Power Apps Canvas Studio makers.

## `RecPOS.AuditExceptionQueue` — RecPOS Audit & Fraud Exception Queue

Interactive supervisor compliance queue surfacing missing scale photos, voided or adjusted transactions, duplicate license plates, high-volume loads, and unsecured storage items.

| Property | Type | Usage | Description |
|---|---|---|---|
| `dayTransactionsJson` | `Multiple` | `input` | Serialized CanTransactionRecord array for audit screening |
| `userRole` | `SingleLine.Text` | `input` | employee \| supervisor \| manager |
| `currentUserName` | `SingleLine.Text` | `input` | Reviewer display name |
| `hostActionJson` | `Multiple` | `output` | Structured EXCEPTION_REVIEWED action payload |

## `RecPOS.BinTareRegistry` — RecPOS Receiving Bin Tare Registry

Maintains standardized receiving bins, approved tare weights, durable label verification schedules, and periodic recalibration audit logs.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityCode` | `SingleLine.Text` | `input` | Facility code (e.g. DUR) |
| `currentUserName` | `SingleLine.Text` | `input` | Supervisor performing tare verification |
| `binsJson` | `Multiple` | `input` | Serialized ReceivingBinRecord array |
| `auditsJson` | `Multiple` | `input` | Serialized BinTareAuditRecord array |
| `hostActionJson` | `Multiple` | `output` | Structured LOG_BIN_AUDIT action payload |

## `RecPOS.CustomerMirrorCheckIn` — RecPOS Customer Mirror & Self Check-In

Customer-facing screen showing live scale weight and payout verification alongside optional self-service arrival check-in for wait-time tracking.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityName` | `SingleLine.Text` | `input` | Display name of recycling center |
| `activeRateJson` | `Multiple` | `input` | Serialized active PayoutRateRecord |
| `activeTransactionJson` | `Multiple` | `input` | Live transaction mirrored from scale station |
| `queueJson` | `Multiple` | `input` | Current waiting customer queue array |
| `hostActionJson` | `Multiple` | `output` | Structured CUSTOMER_CHECKIN action payload |

## `RecPOS.DailyCashReconciliation` — RecPOS Daily Cash & Shift Reconciliation

Beginning and end-of-day cash kiosk reconciliation ledger with automated pounds-vs-cash comparison, cash variance detection, prior-day discrepancy lock, and dual employee/supervisor sign-off.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityCode` | `SingleLine.Text` | `input` | Facility prefix (e.g. DUR) |
| `operatingDate` | `SingleLine.Text` | `input` | Operating date YYYY-MM-DD |
| `userRole` | `SingleLine.Text` | `input` | employee \| supervisor \| manager |
| `currentUserName` | `SingleLine.Text` | `input` | Signed-in user name |
| `currentReconciliationJson` | `Multiple` | `input` | Serialized DailyReconciliationRecord for today |
| `priorReconciliationJson` | `Multiple` | `input` | Serialized previous operating day reconciliation for discrepancy lock check |
| `dayTransactionsJson` | `Multiple` | `input` | Serialized CanTransactionRecord array for today |
| `hostActionJson` | `Multiple` | `output` | Structured SAVE_RECONCILIATION action payload |

## `RecPOS.InventoryShipmentTracker` — RecPOS Inventory, Shipments & Operating Costs

Tracks secured aluminum awaiting shipment, downstream scrap shipments and resale revenue, inventory weight variance, and monthly program operating expenses.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityCode` | `SingleLine.Text` | `input` | Facility code (e.g. DUR) |
| `currentUserName` | `SingleLine.Text` | `input` | Operations manager name |
| `transactionsJson` | `Multiple` | `input` | Serialized CanTransactionRecord array |
| `shipmentsJson` | `Multiple` | `input` | Serialized AluminumShipmentRecord array |
| `operatingCostsJson` | `Multiple` | `input` | Serialized OperatingCostRecord array |
| `hostActionJson` | `Multiple` | `output` | Structured ADD_SHIPMENT or ADD_OPERATING_COST action payload |

## `RecPOS.PilotKpiDashboard` — RecPOS Pilot KPI & Financial Dashboard

Daily, weekly, monthly, and 90-day Durant pilot executive dashboard computing all 10 program Key Performance Measures, Net Program Contribution, wait times, contamination, and CSV exports.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityName` | `SingleLine.Text` | `input` | Facility title shown on executive dashboard |
| `transactionsJson` | `Multiple` | `input` | Serialized CanTransactionRecord array |
| `shipmentsJson` | `Multiple` | `input` | Serialized AluminumShipmentRecord array |
| `operatingCostsJson` | `Multiple` | `input` | Serialized OperatingCostRecord array |
| `reconciliationsJson` | `Multiple` | `input` | Serialized DailyReconciliationRecord array |
| `hostActionJson` | `Multiple` | `output` | Structured EXPORT_KPI_CSV action payload |

## `RecPOS.PosTransactionWizard` — RecPOS Purchasing Station Wizard

Guided 8-step aluminum can purchasing workflow with locked tare/rate calculations, contamination screening, mandatory scale photo verification, duplicate plate alerts, and secured-storage handoff.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityCode` | `SingleLine.Text` | `input` | Facility prefix (e.g. DUR) |
| `facilityName` | `SingleLine.Text` | `input` | Display name of recycling facility |
| `currentUserName` | `SingleLine.Text` | `input` | Employee display name |
| `currentUserId` | `SingleLine.Text` | `input` | Employee email or ID |
| `userRole` | `SingleLine.Text` | `input` | employee \| supervisor \| manager |
| `activeRateJson` | `Multiple` | `input` | Serialized active PayoutRateRecord |
| `binsJson` | `Multiple` | `input` | Serialized ReceivingBinRecord array |
| `recentTransactionsJson` | `Multiple` | `input` | Serialized recent CanTransactionRecord array for duplicate plate detection |
| `confirmedTransactionJson` | `Multiple` | `input` | Server response from CommitTransaction Flow |
| `hostActionJson` | `Multiple` | `output` | Structured action payload emitted to Canvas App OnChange |

## `RecPOS.RateAndQuoteManager` — RecPOS Payout Rate & Buyer Quote Manager

Management governance console for recording confirmed downstream buyer quotes, checking operating margin spread, publishing customer payout rates with effective dates, or suspending purchasing.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityCode` | `SingleLine.Text` | `input` | Facility code (e.g. DUR) |
| `currentUserName` | `SingleLine.Text` | `input` | Signed-in manager display name |
| `ratesJson` | `Multiple` | `input` | Serialized PayoutRateRecord array |
| `hostActionJson` | `Multiple` | `output` | Structured PUBLISH_RATE action payload |

## `RecPOS.RateSignageBoard` — RecPOS Public Rate Signage Board

High-visibility customer-facing digital signage displaying the active aluminum can payout rate, effective date, suspended-rate notice, and acceptable/prohibited materials.

| Property | Type | Usage | Description |
|---|---|---|---|
| `facilityName` | `SingleLine.Text` | `input` | Display name of recycling center |
| `operatingHours` | `SingleLine.Text` | `input` | Facility hours shown on signage |
| `activeRateJson` | `Multiple` | `input` | Serialized PayoutRateRecord |
| `hostActionJson` | `Multiple` | `output` | Reserved output event channel |

## `RecPOS.ReceiptPreviewPrint` — RecPOS Customer Receipt Preview & Print

Renders thermal-ready and printable customer cash payout receipts containing transaction number, date/time, net payable weight, price per pound, and total payment.

| Property | Type | Usage | Description |
|---|---|---|---|
| `receiptJson` | `Multiple` | `input` | Serialized ReceiptData object from completed transaction |
| `receiptHtml` | `Multiple` | `output` | Printable 80mm thermal HTML receipt emitted to host |
| `hostActionJson` | `Multiple` | `output` | Structured PRINTED or RECEIPT_DONE event emitted to host |

## `RecPOS.ScalePhotoCapture` — RecPOS Scale Photo Capture

Captures and verifies mandatory platform scale photographs alongside entered gross weight and receiving bin ID.

| Property | Type | Usage | Description |
|---|---|---|---|
| `expectedGrossWeightLb` | `Decimal` | `input` | Gross weight entered by employee to verify against photo |
| `binNumber` | `SingleLine.Text` | `input` | Bin ID being weighed |
| `existingPhotoUrl` | `SingleLine.Text` | `input` | Optional saved SharePoint photo URL |
| `photoDataUrl` | `Multiple` | `output` | Compressed JPEG data URL emitted to Canvas host |
| `hostActionJson` | `Multiple` | `output` | Structured action payload emitted on confirmation |

## `RecPOS.SupervisorOverrideModal` — RecPOS Supervisor Override & Void

Role-gated authorization dialog for supervisor-approved manual payment adjustments, tare/rate exceptions, and voids with full audit documentation.

| Property | Type | Usage | Description |
|---|---|---|---|
| `userRole` | `SingleLine.Text` | `input` | employee \| supervisor \| manager |
| `currentUserName` | `SingleLine.Text` | `input` | Signed-in supervisor or employee display name |
| `transactionJson` | `Multiple` | `input` | Serialized transaction details requiring adjustment or void |
| `hostActionJson` | `Multiple` | `output` | Structured SUBMIT_OVERRIDE or CLOSE_MODAL action payload |
