import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../../..");

const EXPECTED_CONTROLS = [
  "PosTransactionWizard",
  "ScalePhotoCapture",
  "SupervisorOverrideModal",
  "ReceiptPreviewPrint",
  "RateSignageBoard",
  "CustomerMirrorCheckIn",
  "DailyCashReconciliation",
  "AuditExceptionQueue",
  "RateAndQuoteManager",
  "BinTareRegistry",
  "InventoryShipmentTracker",
  "PilotKpiDashboard",
];

describe("RecPOS Power Platform Solution & PCF contract integrity", () => {
  it("contains all 12 React Virtual PCF controls with Standard licensing manifests", () => {
    for (const ctrl of EXPECTED_CONTROLS) {
      const manifestPath = path.join(
        REPO_ROOT,
        "pcf-controls",
        ctrl,
        ctrl,
        "ControlManifest.Input.xml"
      );
      expect(fs.existsSync(manifestPath)).toBe(true);
      const xml = fs.readFileSync(manifestPath, "utf8");
      expect(xml).toContain(`namespace="RecPOS"`);
      expect(xml).toContain(`constructor="${ctrl}"`);
      expect(xml).toContain(`control-type="virtual"`);
      expect(xml).toContain(`<external-service-usage enabled="false"`);
      expect(xml).toContain(`<platform-library name="React" version="16.14.0"`);
      expect(xml).toContain(`<platform-library name="Fluent" version="9.68.0"`);
      expect(xml).toContain(`name="hostActionJson"`);
    }
  });

  it("registers all 12 PCF projects inside solutions/RecPOS.Core/RecPOS.Core.cdsproj", () => {
    const cdsproj = fs.readFileSync(
      path.join(REPO_ROOT, "solutions", "RecPOS.Core", "RecPOS.Core.cdsproj"),
      "utf8"
    );
    for (const ctrl of EXPECTED_CONTROLS) {
      expect(cdsproj).toContain(`${ctrl}.pcfproj`);
    }
    expect(cdsproj).toContain("<SolutionPackageType>Both</SolutionPackageType>");
  });

  it("uses Power Platform-valid Solution UniqueNames (no dots) in both Solution.xml files", () => {
    for (const sln of ["RecPOS.Core", "RecPOS.Apps"]) {
      const xml = fs.readFileSync(
        path.join(REPO_ROOT, "solutions", sln, "src", "Other", "Solution.xml"),
        "utf8"
      );
      const match = /<UniqueName>([^<]+)<\/UniqueName>/.exec(xml);
      expect(match).not.toBeNull();
      expect(match![1]).toMatch(/^[A-Za-z0-9_]+$/);
    }
  });

  it("references all 12 PCF controls across the 4 Canvas App YAML host definitions", () => {
    const appDirs = [
      "RecPOS.PurchasingStation",
      "RecPOS.CustomerDisplay",
      "RecPOS.DailyReconciliation",
      "RecPOS.AdminAnalytics",
    ];
    const combinedYaml = appDirs
      .map((dir) =>
        fs.readFileSync(path.join(REPO_ROOT, "canvas-apps", dir, "Screen.fx.yaml"), "utf8")
      )
      .join("\n");

    for (const ctrl of EXPECTED_CONTROLS) {
      expect(combinedYaml).toContain(`RecPOS.${ctrl}`);
    }
  });

  it("validates all 5 Power Automate Cloud Flow JSON definitions and connection references", () => {
    const flowsDir = path.join(REPO_ROOT, "flows");
    const files = fs.readdirSync(flowsDir).filter((f) => f.endsWith(".json"));
    expect(files).toHaveLength(5);

    for (const file of files) {
      const parsed = JSON.parse(fs.readFileSync(path.join(flowsDir, file), "utf8")) as {
        properties?: {
          connectionReferences?: Record<string, unknown>;
          definition?: { triggers?: Record<string, unknown>; actions?: Record<string, unknown> };
        };
      };
      expect(parsed.properties?.connectionReferences).toBeDefined();
      expect(parsed.properties?.definition?.triggers).toBeDefined();
      expect(parsed.properties?.definition?.actions).toBeDefined();
    }

    const packedDir = path.join(REPO_ROOT, "solutions", "RecPOS.Apps", "src", "Workflows");
    const packedJson = fs.readdirSync(packedDir).filter((f) => f.endsWith(".json"));
    const packedMeta = fs.readdirSync(packedDir).filter((f) => f.endsWith(".json.data.xml"));
    expect(packedJson).toHaveLength(5);
    expect(packedMeta).toHaveLength(5);
  });

  it("validates SharePoint provisioning schema includes indexed delegation columns and role groups", () => {
    const schema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "provisioning", "sharepoint", "schema.json"), "utf8")
    ) as {
      securityGroups: Array<{ name: string }>;
      lists: Array<{ name: string; columns: Array<{ name: string; indexed?: boolean }> }>;
      documentLibraries: Array<{ name: string }>;
    };

    expect(schema.securityGroups.map((g) => g.name)).toEqual([
      "RecPOS-Employees",
      "RecPOS-Supervisors",
      "RecPOS-Managers",
    ]);
    expect(schema.documentLibraries.map((d) => d.name)).toContain("RecPOS_ScalePhotos");
    const txns = schema.lists.find((l) => l.name === "RecPOS_CanTransactions");
    expect(txns).toBeDefined();
    const indexedCols = txns!.columns.filter((c) => c.indexed).map((c) => c.name);
    expect(indexedCols).toEqual(
      expect.arrayContaining([
        "TransactionNumber",
        "FacilityCode",
        "OperatingDate",
        "VehicleLicensePlate",
        "PaymentStatus",
      ])
    );
  });
});
