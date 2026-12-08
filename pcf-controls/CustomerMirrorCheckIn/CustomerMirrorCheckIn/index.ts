import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  CanTransactionRecord,
  CustomerQueueEntry,
  PayoutRateRecord,
  SAMPLE_PAYOUT_RATES,
  SAMPLE_QUEUE,
  SAMPLE_TRANSACTIONS,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { CustomerMirrorCheckInApp } from "./CustomerMirrorCheckInApp";

export class CustomerMirrorCheckIn implements ComponentFramework.ReactControl<IInputs, IOutputs> {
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
      "Durant Recycling Facility"
    );
    const activeRate = parseJsonSafe<PayoutRateRecord>(
      context.parameters.activeRateJson.raw,
      SAMPLE_PAYOUT_RATES[0]
    );
    const activeTransaction = parseJsonSafe<CanTransactionRecord | undefined>(
      context.parameters.activeTransactionJson.raw,
      SAMPLE_TRANSACTIONS[0]
    );
    const queue = parseJsonSafe<CustomerQueueEntry[]>(
      context.parameters.queueJson.raw,
      SAMPLE_QUEUE
    );

    return React.createElement(CustomerMirrorCheckInApp, {
      facilityName,
      activeRate,
      activeTransaction,
      queue,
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
