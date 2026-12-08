import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  PayoutRateRecord,
  SAMPLE_PAYOUT_RATES,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { RateSignageBoardApp } from "./RateSignageBoardApp";

export class RateSignageBoard implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  public init(context: ComponentFramework.Context<IInputs>): void {
    context.mode.trackContainerResize(true);
  }

  public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
    const facilityName = nonEmptyText(
      context.parameters.facilityName.raw,
      "Durant Recycling Facility"
    );
    const operatingHours = nonEmptyText(
      context.parameters.operatingHours.raw,
      "Mon–Sat 8:00 AM – 5:00 PM"
    );
    const activeRate = parseJsonSafe<PayoutRateRecord>(
      context.parameters.activeRateJson.raw,
      SAMPLE_PAYOUT_RATES[0]
    );

    return React.createElement(RateSignageBoardApp, {
      facilityName,
      operatingHours,
      activeRate,
    });
  }

  public getOutputs(): IOutputs {
    return {
      hostActionJson: "",
    };
  }

  public destroy(): void {
    // Managed by React virtual control host
  }
}
