import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { ReceiptData, parseJsonSafe } from "@recpos/shared-core";
import { ReceiptPreviewPrintApp } from "./ReceiptPreviewPrintApp";

const DEFAULT_RECEIPT: ReceiptData = {
  facilityName: "Durant Recycling Facility",
  transactionNumber: "DUR-20261208-0001",
  transactionDateTime: "2026-12-08T08:35:00Z",
  customerName: "Jordan Miller",
  binNumber: "BIN-001",
  grossWeightLb: 87.5,
  binTareWeightLb: 12.5,
  netPayableWeightLb: 75.0,
  payoutRatePerLb: 0.4,
  totalPayment: 30.0,
  employeeName: "Alex Rivera",
};

export class ReceiptPreviewPrint implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  private notifyOutputChanged!: () => void;
  private receiptHtml = "";
  private hostActionJson = "";

  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void
  ): void {
    this.notifyOutputChanged = notifyOutputChanged;
    context.mode.trackContainerResize(true);
  }

  public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
    const receipt = parseJsonSafe<ReceiptData>(
      context.parameters.receiptJson.raw,
      DEFAULT_RECEIPT
    );

    return React.createElement(ReceiptPreviewPrintApp, {
      receipt,
      onEmitAction: (html: string, actionJson: string) => {
        this.receiptHtml = html;
        this.hostActionJson = actionJson;
        this.notifyOutputChanged();
      },
    });
  }

  public getOutputs(): IOutputs {
    return {
      receiptHtml: this.receiptHtml,
      hostActionJson: this.hostActionJson,
    };
  }

  public destroy(): void {
    // Managed by React virtual control host
  }
}
