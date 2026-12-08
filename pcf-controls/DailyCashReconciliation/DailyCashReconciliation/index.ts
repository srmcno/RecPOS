import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  CanTransactionRecord,
  DailyReconciliationRecord,
  SAMPLE_RECONCILIATIONS,
  SAMPLE_TRANSACTIONS,
  UserRole,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { DailyCashReconciliationApp } from "./DailyCashReconciliationApp";

export class DailyCashReconciliation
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
    const operatingDate = nonEmptyText(
      context.parameters.operatingDate.raw,
      new Date().toISOString().slice(0, 10)
    );
    const rawRole = nonEmptyText(context.parameters.userRole.raw, "supervisor").toLowerCase();
    const userRole: UserRole =
      rawRole === "manager" || rawRole === "supervisor" ? rawRole : "employee";
    const currentUserName = nonEmptyText(
      context.parameters.currentUserName.raw,
      "Shift Supervisor"
    );

    const currentReconciliation = parseJsonSafe<DailyReconciliationRecord | undefined>(
      context.parameters.currentReconciliationJson.raw,
      undefined
    );
    const priorReconciliation = parseJsonSafe<DailyReconciliationRecord | undefined>(
      context.parameters.priorReconciliationJson.raw,
      SAMPLE_RECONCILIATIONS[0]
    );
    const dayTransactions = parseJsonSafe<CanTransactionRecord[]>(
      context.parameters.dayTransactionsJson.raw,
      SAMPLE_TRANSACTIONS
    );

    return React.createElement(DailyCashReconciliationApp, {
      facilityCode,
      operatingDate,
      userRole,
      currentUserName,
      currentReconciliation,
      priorReconciliation,
      dayTransactions,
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
