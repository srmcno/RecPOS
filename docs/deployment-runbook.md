# RecPOS Deployment Runbook — Durant 90-Day Pilot

## Prerequisites
- Microsoft 365 tenant with SharePoint Online and Power Platform (Standard M365 Power Apps & Power Automate licenses).
- Power Platform Admin Center (PPAC) permissions to enable **Power Apps component framework for canvas apps** on target environments (Dev / Test / Prod).
- Workstation / CI toolchain: Node.js 22+, .NET SDK 8/10+, Power Platform CLI (`pac`), and `PnP.PowerShell` module for SharePoint provisioning.

---

## Step 1 — Enable PCF Controls for Canvas Apps
1. Open **Power Platform Admin Center** → **Environments** → select your target environment.
2. Go to **Settings** → **Product** → **Features**.
3. Turn **ON**: **Power Apps component framework for canvas apps**.
4. Click **Save**.

---

## Step 2 — Provision SharePoint Lists, Libraries & Permission Boundaries
Run the included provisioning script against your dedicated SharePoint site:

```powershell
Install-Module PnP.PowerShell -Scope CurrentUser
./provisioning/sharepoint/Provision-RecPOS-SharePoint.ps1 `
    -SiteUrl "https://<tenant>.sharepoint.com/sites/RecPOS" `
    -ServiceAccountUpn "svc-recpos-flow@<tenant>.onmicrosoft.com" `
    -SeedDurantPilotData
```

Verify in SharePoint:
- All 11 Lists and 2 Document Libraries (`RecPOS_ScalePhotos`, `RecPOS_PilotReports`) are created with indexed columns.
- Users are added to `RecPOS-Employees`, `RecPOS-Supervisors`, or `RecPOS-Managers`.
- Apply your organization's Microsoft Purview **records-retention label** to `RecPOS_CanTransactions` and `RecPOS_ScalePhotos`.

---

## Step 3 — Build & Import Power Platform Solutions
From the repository root:

```bash
npm install
npm run build:all
```

This runs:
1. `@recpos/shared-core` TypeScript build & Vitest unit test suite.
2. `pcf-scripts build` for all **12 React Virtual PCF controls**.
3. `dotnet build -c Release` on `solutions/RecPOS.Core` and `solutions/RecPOS.Apps`, producing both **Unmanaged** (for Dev) and **Managed** (for Test/Prod) `.zip` solution packages in `solutions/RecPOS.Core/bin/Release/` and `solutions/RecPOS.Apps/bin/Release/`.

Import order in **make.powerapps.com** → **Solutions** (or via `pac solution import`):
1. Import **`RecPOS.Core`** first (`RecPOS.Core_managed.zip` for Test/Prod, or `RecPOS.Core.zip` for Dev).
   - Set Environment Variables during import:
     - `recpos_SharePointSiteUrl`: `https://<tenant>.sharepoint.com/sites/RecPOS`
     - `recpos_FacilityCode`: `DUR`
     - `recpos_ManagerAlertEmail`: `<management-alerts@domain.com>`
   - Bind Connection References (`recpos_sharedsharepointonline`, `recpos_sharedoffice365`) — bind `recpos_sharedsharepointonline` for Flows 1–3 to the dedicated service account.
2. Import **`RecPOS.Apps`** second.
3. Open each Canvas App in Power Apps Studio (or create from the YAML host templates in `canvas-apps/`):
   - In Studio, click **Insert** → **Get more components** → **Code** tab → select the `RecPOS.*` PCF components from `RecPOS_Core`.
   - Bind the SharePoint Lists and Flows per `canvas-apps/<AppName>/Screen.fx.yaml`.
   - Share each app strictly with its authorized Entra/SharePoint group (`RecPOS-Employees`, `RecPOS-Supervisors`, `RecPOS-Managers`).

---

## Step 4 — Pre-Launch Pricing & Equipment Checklist (Durant Facility)
Before switching the Durant payout rate from **Suspended** to **Active**:
1. Obtain a **written or same-day resale quote** from the downstream aluminum scrap buyer.
2. Open **App 4 (Program Admin & Pilot Analytics)** → **Rates & Quotes** tab → enter buyer quote and verify the **Margin Guardrail** shows healthy spread above operating costs (per the specification's *Important Pricing Recommendation*, do not default blindly to \$0.40/lb if confirmed resale is only \$0.40/lb).
3. Verify physical tare weights of all receiving bins on the platform scale and log initial verification in **Bin Tare Registry**.
4. Confirm physical durable labels on every bin match the registered bin number and approved tare weight.
5. Configure thermal receipt printer (80mm) as default browser printer on the Scale Station tablet and test a `$0.00` training run.
6. Confirm security camera coverage at the platform scale, cash kiosk, and secured storage cage.
7. Open **App 3 (Daily Cash & Audit Reconciliation)** to record Day-1 Beginning Kiosk Cash.
