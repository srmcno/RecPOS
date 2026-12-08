import * as React from "react";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Divider,
  FluentProvider,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Text,
  Textarea,
  Title2,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  CanTransactionRecord,
  DailyReconciliationRecord,
  ShiftStatus,
  UserRole,
  buildDailyAuditExceptions,
  calculateCashReconciliation,
  canStartNextOperatingPeriod,
  createHostAction,
  roundCurrency,
  roundWeight,
} from "@recpos/shared-core";

export interface DailyCashReconciliationProps {
  facilityCode: string;
  operatingDate: string;
  userRole: UserRole;
  currentUserName: string;
  currentReconciliation?: DailyReconciliationRecord;
  priorReconciliation?: DailyReconciliationRecord;
  dayTransactions: CanTransactionRecord[];
  onEmitAction: (actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    padding: "16px",
    backgroundColor: tokens.colorNeutralBackground2,
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    boxSizing: "border-box",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
  },
  kpiStrip: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "10px",
  },
  kpiCard: {
    padding: "12px",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  gridTwo: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "14px",
  },
  card: {
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    flexWrap: "wrap",
  },
});

export const DailyCashReconciliationApp: React.FC<DailyCashReconciliationProps> = (props) => {
  const styles = useStyles();
  const isSupervisor = props.userRole === "supervisor" || props.userRole === "manager";

  const [beginningCashText, setBeginningCashText] = React.useState<string>(
    String(props.currentReconciliation?.beginningKioskCash ?? 1500)
  );
  const [cashAddedText, setCashAddedText] = React.useState<string>(
    String(props.currentReconciliation?.cashAddedToKiosk ?? 0)
  );
  const [actualEndingText, setActualEndingText] = React.useState<string>(
    props.currentReconciliation?.actualEndingCash !== undefined
      ? String(props.currentReconciliation.actualEndingCash)
      : ""
  );
  const [materialSecuredConfirmed, setMaterialSecuredConfirmed] = React.useState<boolean>(
    props.currentReconciliation?.allMaterialSecuredConfirmed ?? false
  );
  const [discrepancyNotes, setDiscrepancyNotes] = React.useState<string>(
    props.currentReconciliation?.discrepancyNotes ?? ""
  );
  const [savedNotice, setSavedNotice] = React.useState<string>("");

  const priorGate = React.useMemo(
    () => canStartNextOperatingPeriod(props.priorReconciliation),
    [props.priorReconciliation]
  );

  // Aggregate daily POS activity
  const paidTxns = React.useMemo(
    () => props.dayTransactions.filter((t) => t.paymentStatus === "Paid"),
    [props.dayTransactions]
  );
  const rejectedCount = React.useMemo(
    () =>
      props.dayTransactions.filter(
        (t) => t.inspectionStatus === "Rejected" || t.paymentStatus === "RejectedNoPay"
      ).length,
    [props.dayTransactions]
  );
  const systemDispensed = React.useMemo(
    () => roundCurrency(paidTxns.reduce((sum, t) => sum + t.finalPayment, 0)),
    [paidTxns]
  );
  const totalPounds = React.useMemo(
    () => roundWeight(paidTxns.reduce((sum, t) => sum + t.netPayableWeightLb, 0)),
    [paidTxns]
  );
  const avgPayoutPerLb = totalPounds > 0 ? roundCurrency(systemDispensed / totalPounds) : 0;

  const exceptions = React.useMemo(
    () => buildDailyAuditExceptions(props.dayTransactions),
    [props.dayTransactions]
  );
  const missingPhotoCount = exceptions.filter((e) => e.category === "MissingScalePhoto").length;
  const voidAdjustedCount = exceptions.filter((e) => e.category === "VoidedOrAdjusted").length;
  const dupPlateCount = exceptions.filter((e) => e.category === "DuplicateLicensePlate").length;

  const beginningKioskCash = Number.parseFloat(beginningCashText) || 0;
  const cashAddedToKiosk = Number.parseFloat(cashAddedText) || 0;
  const actualEndingCash =
    actualEndingText.trim().length > 0
      ? Number.parseFloat(actualEndingText) || 0
      : roundCurrency(beginningKioskCash + cashAddedToKiosk - systemDispensed);

  const cashMath = React.useMemo(
    () =>
      calculateCashReconciliation({
        beginningKioskCash,
        cashAddedToKiosk,
        systemTotalCashDispensed: systemDispensed,
        actualEndingCash,
      }),
    [beginningKioskCash, cashAddedToKiosk, systemDispensed, actualEndingCash]
  );

  const hasAnyDiscrepancy = cashMath.hasDiscrepancy || missingPhotoCount > 0;

  const emitReconciliation = (targetStatus: ShiftStatus): void => {
    const payload: DailyReconciliationRecord = {
      id: props.currentReconciliation?.id ?? `REC-${props.facilityCode}-${props.operatingDate}`,
      facilityCode: props.facilityCode,
      operatingDate: props.operatingDate,
      shiftStatus: targetStatus,
      beginningKioskCash,
      cashAddedToKiosk,
      systemTotalCashDispensed: systemDispensed,
      expectedEndingCash: cashMath.expectedEndingCash,
      actualEndingCash,
      cashVariance: cashMath.cashVariance,
      transactionCount: paidTxns.length,
      rejectedLoadCount: rejectedCount,
      totalPoundsPurchased: totalPounds,
      averagePayoutPerLb: avgPayoutPerLb,
      voidedAdjustedCount: voidAdjustedCount,
      missingPhotoCount,
      duplicatePlateAlertCount: dupPlateCount,
      allMaterialSecuredConfirmed: materialSecuredConfirmed,
      discrepancyNotes: discrepancyNotes.trim(),
      employeeSignedBy:
        targetStatus === "PendingSupervisorReview"
          ? props.currentUserName
          : props.currentReconciliation?.employeeSignedBy ?? props.currentUserName,
      employeeSignedAt:
        props.currentReconciliation?.employeeSignedAt ?? new Date().toISOString(),
      supervisorSignedBy:
        targetStatus === "Reconciled" || targetStatus === "DiscrepancyReported"
          ? props.currentUserName
          : props.currentReconciliation?.supervisorSignedBy,
      supervisorSignedAt:
        targetStatus === "Reconciled" || targetStatus === "DiscrepancyReported"
          ? new Date().toISOString()
          : props.currentReconciliation?.supervisorSignedAt,
    };
    props.onEmitAction(JSON.stringify(createHostAction("SAVE_RECONCILIATION", payload)));
    setSavedNotice(`Daily reconciliation saved with status: ${targetStatus}`);
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <div className={styles.header}>
          <div>
            <Title2>Daily Cash Kiosk &amp; Shift Reconciliation ({props.operatingDate})</Title2>
            <Text size={200}>
              Facility: {props.facilityCode} | Signed in: {props.currentUserName} (
              {props.userRole.toUpperCase()})
            </Text>
          </div>
          <Badge
            appearance="filled"
            color={hasAnyDiscrepancy ? "danger" : "success"}
            size="large"
          >
            Cash Variance: ${cashMath.cashVariance.toFixed(2)}
          </Badge>
        </div>

        {!priorGate.allowed && (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Prior Operating Period Unresolved</MessageBarTitle>
              {priorGate.reason}
            </MessageBarBody>
          </MessageBar>
        )}

        {savedNotice && (
          <MessageBar intent="success">
            <MessageBarBody>{savedNotice}</MessageBarBody>
          </MessageBar>
        )}

        {/* Automated Daily Activity Summary */}
        <div className={styles.kpiStrip}>
          <Card className={styles.kpiCard}>
            <Text size={200}>Paid Transactions</Text>
            <Title3>{paidTxns.length}</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Total Pounds Purchased</Text>
            <Title3>{totalPounds.toFixed(2)} lb</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>System Cash Dispensed</Text>
            <Title3>${systemDispensed.toFixed(2)}</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Avg Payout / lb</Text>
            <Title3>${avgPayoutPerLb.toFixed(2)}</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Missing Scale Photos</Text>
            <Title3 style={{ color: missingPhotoCount > 0 ? "#c50f1f" : "#107c10" }}>
              {missingPhotoCount}
            </Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Voids / Dup Plates</Text>
            <Title3>
              {voidAdjustedCount} / {dupPlateCount}
            </Title3>
          </Card>
        </div>

        <div className={styles.gridTwo}>
          {/* Cash Kiosk Ledger */}
          <Card className={styles.card}>
            <Title3>Kiosk Cash Ledger</Title3>
            <div className={styles.field}>
              <Text weight="semibold">Beginning Kiosk Cash ($)</Text>
              <Input
                type="number"
                step="0.01"
                value={beginningCashText}
                onChange={(_, d) => setBeginningCashText(d.value)}
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Cash Added to Kiosk During Day ($)</Text>
              <Input
                type="number"
                step="0.01"
                value={cashAddedText}
                onChange={(_, d) => setCashAddedText(d.value)}
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Expected Ending Cash Balance (System Calculated)</Text>
              <Input readOnly value={`$${cashMath.expectedEndingCash.toFixed(2)}`} />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Actual Counted Ending Cash Balance ($)</Text>
              <Input
                type="number"
                step="0.01"
                value={actualEndingText}
                onChange={(_, d) => setActualEndingText(d.value)}
                placeholder={cashMath.expectedEndingCash.toFixed(2)}
              />
            </div>
          </Card>

          {/* Controls & Dual Sign-Off */}
          <Card className={styles.card}>
            <Title3>End-of-Day Controls &amp; Dual Sign-Off</Title3>
            <Checkbox
              checked={materialSecuredConfirmed}
              onChange={(_, d) => setMaterialSecuredConfirmed(Boolean(d.checked))}
              label="Confirmed: All purchased aluminum has been transferred into secured storage"
            />
            <div className={styles.field}>
              <Text weight="semibold">
                Discrepancy / Unusual Activity Notes {hasAnyDiscrepancy ? "(Required)" : "(Optional)"}
              </Text>
              <Textarea
                value={discrepancyNotes}
                onChange={(_, d) => setDiscrepancyNotes(d.value)}
                placeholder="Document any cash variance, missing photo follow-up, or duplicate plate review..."
              />
            </div>
            <Divider />
            <div className={styles.actions}>
              <Button appearance="secondary" onClick={() => emitReconciliation("Open")}>
                Save Opening / Mid-Day Cash
              </Button>
              <Button
                appearance="secondary"
                disabled={!materialSecuredConfirmed}
                onClick={() => emitReconciliation("PendingSupervisorReview")}
              >
                Employee Submit for Review
              </Button>
              <Button
                appearance="primary"
                disabled={
                  !isSupervisor ||
                  !materialSecuredConfirmed ||
                  (hasAnyDiscrepancy && discrepancyNotes.trim().length < 5)
                }
                onClick={() =>
                  emitReconciliation(hasAnyDiscrepancy ? "DiscrepancyReported" : "Reconciled")
                }
              >
                {hasAnyDiscrepancy
                  ? "Supervisor Sign-Off & Report Discrepancy"
                  : "Supervisor Final Sign-Off (Reconciled)"}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </FluentProvider>
  );
};
