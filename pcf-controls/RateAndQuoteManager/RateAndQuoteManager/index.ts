import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  PayoutRateRecord,
  SAMPLE_PAYOUT_RATES,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { RateAndQuoteManagerApp } from "./RateAndQuoteManagerApp";

export class RateAndQuoteManager implements ComponentFramework.ReactControl<IInputs, IOutputs> {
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
    const rates = parseJsonSafe<PayoutRateRecord[]>(
      context.parameters.ratesJson.raw,
      SAMPLE_PAYOUT_RATES
    );

    return React.createElement(RateAndQuoteManagerApp, {
      facilityCode,
      currentUserName,
      rates,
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
