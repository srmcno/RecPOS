# RecPOS Architecture Guide

## Overview
**RecPOS** implements the **Aluminum Can Purchasing Program** (90-Day Durant Recycling Facility Pilot) as two layered Microsoft Power Platform Solutions built around **4 Canvas Apps** hosting **12 reusable React Virtual PCF controls** and **5 Power Automate Cloud Flows**, backed by SharePoint Lists and Document Libraries (Microsoft 365 Standard licensing).

## Solution Layering

1. **`RecPOS_Core` (`solutions/RecPOS.Core`)**
   - Packages all **12 React Virtual PCF Controls** (`RecPOS.*`) using Power Apps platform libraries (`React 16.14.0`, `Fluent 9.68.0`) with `external-service-usage enabled="false"` (Standard licensing).
   - Packages shared Environment Variables (`recpos_SharePointSiteUrl`, `recpos_FacilityCode`, `recpos_ManagerAlertEmail`) and Connection References (`recpos_sharedsharepointonline`, `recpos_sharedoffice365`).
2. **`RecPOS_Apps` (`solutions/RecPOS.Apps`)**
   - Contains the **4 Canvas App shells** (screen YAML blueprints in `canvas-apps/`) and **5 Power Automate Cloud Flows** (workflow definitions in `flows/`).

## Canvas App ↔ PCF Control Contract
Because `context.webAPI` is unavailable inside Canvas Apps, every RecPOS PCF control follows a deterministic **unidirectional data-flow pattern**:

- **Inputs (Canvas → PCF):** Serialized JSON datasets (`activeRateJson`, `binsJson`, `transactionsJson`, etc.) and scalar context props (`facilityCode`, `userRole`, `currentUserName`).
- **Domain Engine (`@recpos/shared-core`):** Shared TypeScript calculation, validation, anti-fraud, KPI, and receipt formatting library bundled cleanly into every PCF control and verified by Vitest unit tests.
- **Outputs (PCF → Canvas):** Every control exposes `hostActionJson` (`usage="output"`) containing a structured `{ actionId, actionType, timestamp, payload }` envelope and triggers `notifyOutputChanged()`. The host Canvas App's `OnChange` formula inspects `actionType` and dispatches Power Fx `Patch(...)` or Power Automate Flow calls.

## Application & PCF Control Inventory

| Canvas App | Embedded PCF Controls | Primary Users |
|---|---|---|
| **1. Purchasing Station** | `RecPOS.PosTransactionWizard`, `RecPOS.ScalePhotoCapture`, `RecPOS.SupervisorOverrideModal`, `RecPOS.ReceiptPreviewPrint` | Receiving Employees & Shift Supervisors |
| **2. Customer Rate Display & Check-In** | `RecPOS.RateSignageBoard`, `RecPOS.CustomerMirrorCheckIn` | Public Customers (Overhead Monitor / Counter Tablet) |
| **3. Daily Cash & Audit Reconciliation** | `RecPOS.DailyCashReconciliation`, `RecPOS.AuditExceptionQueue` | Assigned Employees & Shift Supervisors |
| **4. Program Admin & Pilot Analytics** | `RecPOS.RateAndQuoteManager`, `RecPOS.BinTareRegistry`, `RecPOS.InventoryShipmentTracker`, `RecPOS.PilotKpiDashboard` | Supervisors, Program Managers & Finance |
