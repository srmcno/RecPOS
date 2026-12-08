import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  AluminumShipmentRecord,
  CanTransactionRecord,
  OperatingCostRecord,
  SAMPLE_OPERATING_COSTS,
  SAMPLE_SHIPMENTS,
  SAMPLE_TRANSACTIONS,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { InventoryShipmentTrackerApp } from "./InventoryShipmentTrackerApp";

export class InventoryShipmentTracker
  implements ComponentFramework.ReactControl<IInputs, IOutputs>
{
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
    const facilityCode = nonEmptyText(context.parameters.facilityCode.raw, "DUR");
    const currentUserName = nonEmptyText(
      context.parameters.currentUserName.raw,
      "Operations Manager"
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

    return React.createElement(InventoryShipmentTrackerApp, {
      facilityCode,
      currentUserName,
      transactions,
      shipments,
      operatingCosts,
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
