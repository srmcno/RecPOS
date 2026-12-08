import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  BinTareAuditRecord,
  ReceivingBinRecord,
  SAMPLE_BINS,
  SAMPLE_BIN_AUDITS,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { BinTareRegistryApp } from "./BinTareRegistryApp";

export class BinTareRegistry implements ComponentFramework.ReactControl<IInputs, IOutputs> {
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
      "Shift Supervisor"
    );
    const bins = parseJsonSafe<ReceivingBinRecord[]>(context.parameters.binsJson.raw, SAMPLE_BINS);
    const audits = parseJsonSafe<BinTareAuditRecord[]>(
      context.parameters.auditsJson.raw,
      SAMPLE_BIN_AUDITS
    );

    return React.createElement(BinTareRegistryApp, {
      facilityCode,
      currentUserName,
      bins,
      audits,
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
