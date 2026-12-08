import * as React from "react";
import {
  Badge,
  Button,
  Card,
  FluentProvider,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Select,
  Text,
  Textarea,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import { AdjustmentType, UserRole, createHostAction } from "@recpos/shared-core";

export interface OverrideTargetTransaction {
  transactionNumber: string;
  customerName?: string;
  vehicleLicensePlate?: string;
  binNumber?: string;
  binTareWeightLb?: number;
  payoutRatePerLb?: number;
  calculatedPayment?: number;
  requestedBy?: string;
}

export interface SupervisorOverrideModalProps {
  userRole: UserRole;
  currentUserName: string;
  transaction: OverrideTargetTransaction;
  onEmitAction: (actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    padding: "16px",
    backgroundColor: tokens.colorNeutralBackground2,
    minHeight: "100%",
    boxSizing: "border-box",
  },
  card: {
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    maxWidth: "620px",
    margin: "0 auto",
    borderTop: "4px solid #c50f1f",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  row: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
  },
});

export const SupervisorOverrideModalApp: React.FC<SupervisorOverrideModalProps> = (props) => {
  const styles = useStyles();
  const isAuthorized = props.userRole === "supervisor" || props.userRole === "manager";
  const [adjustmentType, setAdjustmentType] = React.useState<AdjustmentType>("PaymentOverride");
  const [adjustedValue, setAdjustedValue] = React.useState<string>("");
  const [reason, setReason] = React.useState<string>("");
  const [submitted, setSubmitted] = React.useState<boolean>(false);

  const originalValue = React.useMemo(() => {
    switch (adjustmentType) {
      case "PaymentOverride":
        return `$${(props.transaction.calculatedPayment ?? 0).toFixed(2)}`;
      case "TareOverride":
        return `${(props.transaction.binTareWeightLb ?? 0).toFixed(2)} lb`;
      case "RateOverride":
        return `$${(props.transaction.payoutRatePerLb ?? 0).toFixed(2)}/lb`;
      case "Void":
        return `Paid ($${(props.transaction.calculatedPayment ?? 0).toFixed(2)})`;
    }
  }, [adjustmentType, props.transaction]);

  const canSubmit =
    isAuthorized &&
    reason.trim().length >= 8 &&
    (adjustmentType === "Void" || adjustedValue.trim().length > 0);

  const handleSubmit = (): void => {
    if (!canSubmit) return;
    const payload = {
      transactionNumber: props.transaction.transactionNumber,
      adjustmentType,
      originalValue,
      adjustedValue: adjustmentType === "Void" ? "VOIDED ($0.00)" : adjustedValue.trim(),
      reason: reason.trim(),
      requestedBy: props.transaction.requestedBy ?? props.currentUserName,
      authorizedBy: props.currentUserName,
      authorizedDateTime: new Date().toISOString(),
    };
    props.onEmitAction(JSON.stringify(createHostAction("SUBMIT_OVERRIDE", payload)));
    setSubmitted(true);
  };

  const handleClose = (): void => {
    props.onEmitAction(JSON.stringify(createHostAction("CLOSE_MODAL", {})));
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <Card className={styles.card}>
          <div className={styles.row}>
            <Title3>Supervisor Override &amp; Void Authorization</Title3>
            <Badge appearance="filled" color={isAuthorized ? "success" : "danger"}>
              Role: {props.userRole.toUpperCase()}
            </Badge>
          </div>

          <Text size={300}>
            Transaction: <strong>{props.transaction.transactionNumber}</strong>
            {props.transaction.customerName ? ` | Customer: ${props.transaction.customerName}` : ""}
            {props.transaction.binNumber ? ` | Bin: ${props.transaction.binNumber}` : ""}
          </Text>

          {!isAuthorized && (
            <MessageBar intent="error">
              <MessageBarBody>
                <MessageBarTitle>Supervisor Authorization Required</MessageBarTitle>
                Frontline employees cannot manually alter bin tare weights, payout rates, or final
                payments. A Shift Supervisor or Program Manager must sign in to authorize this
                action.
              </MessageBarBody>
            </MessageBar>
          )}

          {submitted && (
            <MessageBar intent="success">
              <MessageBarBody>
                Override logged to immutable audit trail and management alert queued.
              </MessageBarBody>
            </MessageBar>
          )}

          <div className={styles.field}>
            <Text weight="semibold">Adjustment Type</Text>
            <Select
              disabled={!isAuthorized}
              value={adjustmentType}
              onChange={(_, d) => setAdjustmentType(d.value as AdjustmentType)}
            >
              <option value="PaymentOverride">Manual Cash Payment Adjustment</option>
              <option value="TareOverride">Receiving Bin Tare Exception</option>
              <option value="RateOverride">Payout Rate Exception</option>
              <option value="Void">Void Transaction</option>
            </Select>
          </div>

          <div className={styles.field}>
            <Text weight="semibold">Original System Value (Read-Only)</Text>
            <Input readOnly value={originalValue} />
          </div>

          {adjustmentType !== "Void" && (
            <div className={styles.field}>
              <Text weight="semibold">Supervisor Approved Value *</Text>
              <Input
                disabled={!isAuthorized}
                value={adjustedValue}
                onChange={(_, d) => setAdjustedValue(d.value)}
                placeholder="Enter approved value (e.g. $28.50 or 13.0 lb)"
              />
            </div>
          )}

          <div className={styles.field}>
            <Text weight="semibold">Mandatory Audit Justification (min. 8 characters) *</Text>
            <Textarea
              disabled={!isAuthorized}
              value={reason}
              onChange={(_, d) => setReason(d.value)}
              placeholder="Document exact reason for adjustment or void..."
            />
          </div>

          <div className={styles.row}>
            <Button appearance="secondary" onClick={handleClose}>
              Cancel / Close
            </Button>
            <Button appearance="primary" disabled={!canSubmit} onClick={handleSubmit}>
              Authorize &amp; Log Audit Record
            </Button>
          </div>
        </Card>
      </div>
    </FluentProvider>
  );
};
