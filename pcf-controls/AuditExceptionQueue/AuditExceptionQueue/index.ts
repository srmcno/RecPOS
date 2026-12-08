import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import {
  CanTransactionRecord,
  SAMPLE_TRANSACTIONS,
  UserRole,
  nonEmptyText,
  parseJsonSafe,
} from "@recpos/shared-core";
import { AuditExceptionQueueApp } from "./AuditExceptionQueueApp";

export class AuditExceptionQueue implements ComponentFramework.ReactControl<IInputs, IOutputs> {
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
    const dayTransactions = parseJsonSafe<CanTransactionRecord[]>(
      context.parameters.dayTransactionsJson.raw,
      SAMPLE_TRANSACTIONS
    );
    const rawRole = nonEmptyText(context.parameters.userRole.raw, "supervisor").toLowerCase();
    const userRole: UserRole =
      rawRole === "manager" || rawRole === "supervisor" ? rawRole : "employee";
    const currentUserName = nonEmptyText(
      context.parameters.currentUserName.raw,
      "Shift Supervisor"
    );

    return React.createElement(AuditExceptionQueueApp, {
      dayTransactions,
      userRole,
      currentUserName,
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
