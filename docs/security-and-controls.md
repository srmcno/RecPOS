# RecPOS Security, Financial Controls & Privacy Matrix

## Separation of Duties & Tamper Prevention
Because the Aluminum Can Purchasing Program dispenses public cash for recyclable material with resale value, controls are enforced at **three layers**: PCF UI, Power Automate server-side flows, and SharePoint permission boundaries.

| Control Requirement | Enforcement Mechanism |
|---|---|
| **Unique sequential transaction number** | Generated server-side by Flow 1 (`RecPOS-CommitTransaction`) with concurrency degree `1` reading `RecPOS_TransactionCounters` (`DUR-YYYYMMDD-0001`). |
| **Locked bin tare weight & active payout rate** | Employees have **Read-Only** SharePoint permissions on `RecPOS_ReceivingBins` and `RecPOS_PayoutRates`. `PosTransactionWizard` renders tare, net weight, rate, and payout as non-editable, and Flow 1 **recalculates net weight and payment server-side** from SharePoint master lists. |
| **Mandatory scale-weight photograph** | `PosTransactionWizard` blocks payment completion without a captured scale photo. Flow 2 archives photos to `RecPOS_ScalePhotos` with `ContributeNoDelete` permissions. `AuditExceptionQueue` raises a **Critical** alert if any paid record lacks a photo. |
| **Supervisor-only overrides & voids** | `SupervisorOverrideModal` is role-gated to `RecPOS-Supervisors` / `RecPOS-Managers` and writes an immutable entry via Flow 3 (`RecPOS-SupervisorOverride`) into `RecPOS_TransactionAdjustments` with automatic management email notification. |
| **Beginning & end-of-day cash kiosk reconciliation** | `DailyCashReconciliation` computes `Expected Ending Cash = Beginning + Added − System Dispensed` and `Cash Variance = Actual − Expected`, requiring **dual sign-off** (Employee + Supervisor). |
| **Discrepancy resolution before next period** | `canStartNextOperatingPeriod()` blocks opening a new shift until any prior discrepancy has documented notes and supervisor sign-off; Flow 4 sends High-Importance alerts on any cash variance ≠ \$0.00 or missing photo. |
| **Prevent re-presentation of center material** | Every paid transaction requires a confirmed **Secured Storage Handoff** checkbox (`movedToSecuredStorage`), and `detectDuplicatePlates()` flags repeat license plates within a configurable 24-hour window in real time and in the end-of-day audit queue. |
| **Privacy & PII retention** | Customer Name and Vehicle License Plate are stored only in `RecPOS_CanTransactions` and `RecPOS_CustomerQueue` with broken inheritance restricted strictly to authorized Recycling Program groups (`RecPOS-Employees`, `RecPOS-Supervisors`, `RecPOS-Managers`). Apply Microsoft Purview retention labels matching organizational records-retention policy. |
