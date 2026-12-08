import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  CanTransactionRecord,
  PayoutRateRecord,
  ReceivingBinRecord,
  SAMPLE_BINS,
  SAMPLE_PAYOUT_RATES,
  SAMPLE_TRANSACTIONS,
  UserRole,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { PosTransactionWizardApp } from "./PosTransactionWizardApp";

export class PosTransactionWizard implements ComponentFramework.ReactControl<IInputs, IOutputs> {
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
    const facilityName = nonEmptyText(
      context.parameters.facilityName.raw,
      "Durant Recycling Facility"
    );
    const currentUserName = nonEmptyText(
      context.parameters.currentUserName.raw,
      "Station Attendant"
    );
    const currentUserId = nonEmptyText(
      context.parameters.currentUserId.raw,
      "attendant@facility.local"
    );
    const rawRole = nonEmptyText(context.parameters.userRole.raw, "employee").toLowerCase();
    const userRole: UserRole =
      rawRole === "manager" || rawRole === "supervisor" ? rawRole : "employee";

    const activeRate = parseJsonSafe<PayoutRateRecord>(
      context.parameters.activeRateJson.raw,
      SAMPLE_PAYOUT_RATES[0]
    );
    const bins = parseJsonSafe<ReceivingBinRecord[]>(context.parameters.binsJson.raw, SAMPLE_BINS);
    const recentTransactions = parseJsonSafe<CanTransactionRecord[]>(
      context.parameters.recentTransactionsJson.raw,
      SAMPLE_TRANSACTIONS
    );
    const confirmed = parseJsonSafe<{ transactionNumber?: string }>(
      context.parameters.confirmedTransactionJson.raw,
      {}
    );

    return React.createElement(PosTransactionWizardApp, {
      facilityCode,
      facilityName,
      currentUserName,
      currentUserId,
      userRole,
      activeRate,
      bins,
      recentTransactions,
      confirmedTransactionNumber: confirmed.transactionNumber,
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
    // Cleanup managed by React virtual control host
  }
}
