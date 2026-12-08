import * as React from "react";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { UserRole, nonEmptyText, parseJsonSafe } from "@recpos/shared-core";
import {
  OverrideTargetTransaction,
  SupervisorOverrideModalApp,
} from "./SupervisorOverrideModalApp";

export class SupervisorOverrideModal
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
    const rawRole = nonEmptyText(context.parameters.userRole.raw, "employee").toLowerCase();
    const userRole: UserRole =
      rawRole === "manager" || rawRole === "supervisor" ? rawRole : "employee";
    const currentUserName = nonEmptyText(
      context.parameters.currentUserName.raw,
      "Shift Supervisor"
    );
    const transaction = parseJsonSafe<OverrideTargetTransaction>(
      context.parameters.transactionJson.raw,
      {
        transactionNumber: "DUR-20261208-0001",
        customerName: "Jordan Miller",
        binNumber: "BIN-001",
        binTareWeightLb: 12.5,
        payoutRatePerLb: 0.4,
        calculatedPayment: 30.0,
      }
    );

    return React.createElement(SupervisorOverrideModalApp, {
      userRole,
      currentUserName,
      transaction,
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
