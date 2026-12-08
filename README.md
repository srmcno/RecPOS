# RecPOS — Aluminum Can Purchasing Program (Power Platform Solutions + Canvas PCF)

Digital Point of Sale, Customer Rate Signage, Daily Cash Reconciliation, and 90-Day Pilot Analytics suite built as **Microsoft Power Platform Solutions** with **12 React Virtual PCF Controls** designed to embed inside **4 Power Apps Canvas Apps**.

Designed directly from the **Durant Recycling Facility Aluminum Can Purchasing Program** specification.

## Applications & Embedded PCF Controls

| # | Power Apps Canvas App | Embedded PCF Controls (`RecPOS.*`) | Users |
|---|---|---|---|
| **1** | **RecPOS — Purchasing Station** | `PosTransactionWizard`, `ScalePhotoCapture`, `SupervisorOverrideModal`, `ReceiptPreviewPrint` | Receiving Employees & Supervisors |
| **2** | **RecPOS — Customer Rate Display & Check-In** | `RateSignageBoard`, `CustomerMirrorCheckIn` | Public Customers (Monitor / Counter Tablet) |
| **3** | **RecPOS — Daily Cash & Audit Reconciliation** | `DailyCashReconciliation`, `AuditExceptionQueue` | Assigned Employees & Shift Supervisors |
| **4** | **RecPOS — Program Admin & Pilot Analytics** | `RateAndQuoteManager`, `BinTareRegistry`, `InventoryShipmentTracker`, `PilotKpiDashboard` | Supervisors, Program Managers & Finance |

## Repository Structure

- `packages/shared-core/` — Shared TypeScript domain engine & Vitest suite (locked Net Weight & Payout calculations, Buyer Quote Margin Guardrail, 9 Prohibited Materials, Duplicate License Plate anti-fraud detector, Cash & Inventory Variance, 10 KPIs + Net Program Contribution formula, thermal/HTML customer receipt formatter).
- `pcf-controls/` — 12 Power Apps Component Framework (PCF) React Virtual Controls (`React 16.14` + `Fluent UI v9` platform libraries, `external-service-usage enabled="false"` for Standard M365 licensing).
- `solutions/RecPOS.Core/` — Power Platform Solution packaging all 12 PCF controls, Environment Variables, and Connection References (builds Unmanaged + Managed `.zip`).
- `solutions/RecPOS.Apps/` — Power Platform Solution packaging the Canvas App layer and Power Automate Flows.
- `canvas-apps/` — Power Apps Canvas App YAML screen definitions & Power Fx `OnChange` connector/flow bindings.
- `flows/` — 5 Power Automate Cloud Flow definitions (atomic sequential numbering & server-side math verification, scale photo archival, supervisor override audit log, discrepancy alerts, scheduled daily/weekly/monthly digests).
- `provisioning/sharepoint/` — Declarative SharePoint Lists/Document Libraries schema (`schema.json`) and PnP PowerShell deployment script (`Provision-RecPOS-SharePoint.ps1`) with role-based permission boundaries.
- `docs/` — [Architecture](docs/architecture.md), [PCF Property Reference](docs/pcf-property-reference.md), [Security & Financial Controls](docs/security-and-controls.md), and [Deployment Runbook](docs/deployment-runbook.md).

## Quick Start

```bash
# Install workspace dependencies
npm install

# Build shared calculation engine & run unit tests
npm run build:core
npm test

# Build all 12 PCF controls
npm run build:pcf

# Build Unmanaged & Managed Power Platform Solution .zip packages
npm run build:solutions
```

See [docs/deployment-runbook.md](docs/deployment-runbook.md) for Power Platform Admin Center setup, SharePoint provisioning, and Durant 90-day pilot launch steps.
