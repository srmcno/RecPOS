import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { nonEmptyText } from "@recpos/shared-core";
import { ScalePhotoCaptureApp } from "./ScalePhotoCaptureApp";

export class ScalePhotoCapture implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  private notifyOutputChanged!: () => void;
  private photoDataUrl = "";
  private hostActionJson = "";

  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void
  ): void {
    this.notifyOutputChanged = notifyOutputChanged;
    context.mode.trackContainerResize(true);
  }

  public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
    const expectedGrossWeightLb = context.parameters.expectedGrossWeightLb.raw ?? 87.5;
    const binNumber = nonEmptyText(context.parameters.binNumber.raw, "BIN-001");
    const existingRaw = (context.parameters.existingPhotoUrl.raw ?? "").trim();
    const existingPhotoUrl = existingRaw.length > 0 ? existingRaw : undefined;

    return React.createElement(ScalePhotoCaptureApp, {
      expectedGrossWeightLb,
      binNumber,
      existingPhotoUrl,
      onPhotoConfirmed: (dataUrl: string, actionJson: string) => {
        this.photoDataUrl = dataUrl;
        this.hostActionJson = actionJson;
        this.notifyOutputChanged();
      },
    });
  }

  public getOutputs(): IOutputs {
    return {
      photoDataUrl: this.photoDataUrl,
      hostActionJson: this.hostActionJson,
    };
  }

  public destroy(): void {
    // Managed by React virtual control host
  }
}
