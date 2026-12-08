import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  AluminumShipmentRecord,
  CanTransactionRecord,
  DailyReconciliationRecord,
  OperatingCostRecord,
  SAMPLE_OPERATING_COSTS,
  SAMPLE_RECONCILIATIONS,
  SAMPLE_SHIPMENTS,
  SAMPLE_TRANSACTIONS,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { PilotKpiDashboardApp } from "./PilotKpiDashboardApp";

export class PilotKpiDashboard implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  private notifyOutputChanged!: () => void;
  private hostActionJson = "";

  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void
  ): void {
    this.notifyOutputChanged = notifyOutputChanged;
    context.mode.trackContainerResize(true);
  }

  public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
    const facilityName = nonEmptyText(
      context.parameters.facilityName.raw,
      "Durant Recycling Facility (90-Day Pilot)"
    );
    const transactions = parseJsonSafe<CanTransactionRecord[]>(
      context.parameters.transactionsJson.raw,
      SAMPLE_TRANSACTIONS
    );
    const shipments = parseJsonSafe<AluminumShipmentRecord[]>(
      context.parameters.shipmentsJson.raw,
      SAMPLE_SHIPMENTS
    );
    const operatingCosts = parseJsonSafe<OperatingCostRecord[]>(
      context.parameters.operatingCostsJson.raw,
      SAMPLE_OPERATING_COSTS
    );
    const reconciliations = parseJsonSafe<DailyReconciliationRecord[]>(
      context.parameters.reconciliationsJson.raw,
      SAMPLE_RECONCILIATIONS
    );

    return React.createElement(PilotKpiDashboardApp, {
      facilityName,
      transactions,
      shipments,
      operatingCosts,
      reconciliations,
      onEmitAction: (actionJson: string) => {
        this.hostActionJson = actionJson;
        this.notifyOutputChanged();
      },
    });
  }

  public getOutputs(): IOutputs {
    return {
      hostActionJson: this.hostActionJson,
    };
  }

  public destroy(): void {
    // Managed by React virtual control host
  }
}
