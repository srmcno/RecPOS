import * as React from "react";
import {
  Badge,
  Button,
  Card,
  FluentProvider,
  Input,
  MessageBar,
  MessageBarBody,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Textarea,
  Title2,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  BinTareAuditRecord,
  ReceivingBinRecord,
  createHostAction,
  roundWeight,
} from "@recpos/shared-core";

export interface BinTareRegistryProps {
  facilityCode: string;
  currentUserName: string;
  bins: ReceivingBinRecord[];
  audits: BinTareAuditRecord[];
  onEmitAction: (actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    padding: "16px",
    backgroundColor: tokens.colorNeutralBackground2,
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    boxSizing: "border-box",
  },
  gridTwo: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: "16px",
  },
  card: {
    padding: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
});

export const BinTareRegistryApp: React.FC<BinTareRegistryProps> = (props) => {
  const styles = useStyles();
  const [selectedBinNumber, setSelectedBinNumber] = React.useState<string>(
    props.bins[0]?.binNumber ?? ""
  );
  const [measuredTareText, setMeasuredTareText] = React.useState<string>("");
  const [actionTaken, setActionTaken] =
    React.useState<BinTareAuditRecord["actionTaken"]>("Confirmed");
  const [notes, setNotes] = React.useState<string>("");
  const [notice, setNotice] = React.useState<string>("");

  const selectedBin = props.bins.find((b) => b.binNumber === selectedBinNumber);
  const measuredLb = Number.parseFloat(measuredTareText) || 0;
  const previousLb = selectedBin?.approvedTareWeightLb ?? 0;
  const varianceLb = roundWeight(measuredLb - previousLb);

  const handleLogVerification = (): void => {
    if (!selectedBin || measuredLb <= 0) return;
    const payload = {
      binNumber: selectedBin.binNumber,
      verificationDate: new Date().toISOString().slice(0, 10),
      previousTareWeightLb: previousLb,
      measuredTareWeightLb: measuredLb,
      varianceLb,
      verifiedBy: props.currentUserName,
      actionTaken,
      notes: notes.trim() || "Periodic tare check on platform scale.",
    };
    props.onEmitAction(JSON.stringify(createHostAction("LOG_BIN_AUDIT", payload)));
    setNotice(
      `Logged tare verification for ${selectedBin.binNumber} (Measured: ${measuredLb.toFixed(2)} lb, Variance: ${varianceLb.toFixed(2)} lb).`
    );
    setMeasuredTareText("");
    setNotes("");
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <Title2>Standardized Receiving Bin &amp; Tare Weight Registry</Title2>
        {notice && (
          <MessageBar intent="success">
            <MessageBarBody>{notice}</MessageBarBody>
          </MessageBar>
        )}

        <div className={styles.gridTwo}>
          <Card className={styles.card}>
            <Title3>Approved Receiving Bins ({props.bins.length})</Title3>
            <Table size="small">
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Bin ID</TableHeaderCell>
                  <TableHeaderCell>Approved Tare</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Last Verified</TableHeaderCell>
                  <TableHeaderCell>Next Due</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {props.bins.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>
                      <Text weight="semibold">{b.binNumber}</Text>
                    </TableCell>
                    <TableCell>{b.approvedTareWeightLb.toFixed(2)} lb</TableCell>
                    <TableCell>
                      <Badge
                        appearance="filled"
                        color={
                          b.conditionStatus === "Active"
                            ? "success"
                            : b.conditionStatus === "NeedsRecalibration"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {b.conditionStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>{b.lastVerifiedDate}</TableCell>
                    <TableCell>{b.nextVerificationDueDate}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className={styles.card}>
            <Title3>Log Periodic Bin Tare Verification</Title3>
            <Text size={200}>
              Verify empty dry bin weights periodically to catch drift from damage, moisture,
              repairs, or replacement casters. Update physical durable bin labels if tare changes.
            </Text>
            <div className={styles.field}>
              <Text weight="semibold">Select Receiving Bin</Text>
              <Select
                value={selectedBinNumber}
                onChange={(_, d) => setSelectedBinNumber(d.value)}
              >
                {props.bins.map((b) => (
                  <option key={b.binNumber} value={b.binNumber}>
                    {b.binNumber} (Current Approved Tare: {b.approvedTareWeightLb.toFixed(2)} lb)
                  </option>
                ))}
              </Select>
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Measured Empty Scale Weight (lb) *</Text>
              <Input
                type="number"
                step="0.1"
                value={measuredTareText}
                onChange={(_, d) => setMeasuredTareText(d.value)}
                placeholder={selectedBin ? selectedBin.approvedTareWeightLb.toFixed(2) : "12.5"}
              />
            </div>
            {measuredLb > 0 && Math.abs(varianceLb) >= 0.1 && (
              <MessageBar intent="warning">
                <MessageBarBody>
                  Tare weight drifted by {varianceLb > 0 ? "+" : ""}
                  {varianceLb.toFixed(2)} lb from approved {previousLb.toFixed(2)} lb. Update tare
                  and re-label bin before returning to service.
                </MessageBarBody>
              </MessageBar>
            )}
            <div className={styles.field}>
              <Text weight="semibold">Verification Outcome</Text>
              <Select
                value={actionTaken}
                onChange={(_, d) =>
                  setActionTaken(d.value as BinTareAuditRecord["actionTaken"])
                }
              >
                <option value="Confirmed">Confirmed — Matches Approved Tare</option>
                <option value="UpdatedTare">Update Approved Tare &amp; Physical Label</option>
                <option value="FlaggedForRepair">Flag for Repair / Remove from Service</option>
                <option value="Retired">Retire Bin</option>
              </Select>
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Condition / Repair Notes</Text>
              <Textarea
                value={notes}
                onChange={(_, d) => setNotes(d.value)}
                placeholder="Note moisture, caster repairs, or label condition..."
              />
            </div>
            <Button
              appearance="primary"
              disabled={!selectedBin || measuredLb <= 0}
              onClick={handleLogVerification}
            >
              Record Tare Verification Audit
            </Button>
          </Card>
        </div>

        <Card className={styles.card}>
          <Title3>Recent Tare Audit Log ({props.audits.length})</Title3>
          <Table size="small">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Bin</TableHeaderCell>
                <TableHeaderCell>Previous</TableHeaderCell>
                <TableHeaderCell>Measured</TableHeaderCell>
                <TableHeaderCell>Variance</TableHeaderCell>
                <TableHeaderCell>Action</TableHeaderCell>
                <TableHeaderCell>Verified By</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.audits.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>{a.verificationDate}</TableCell>
                  <TableCell>{a.binNumber}</TableCell>
                  <TableCell>{a.previousTareWeightLb.toFixed(2)} lb</TableCell>
                  <TableCell>{a.measuredTareWeightLb.toFixed(2)} lb</TableCell>
                  <TableCell>{a.varianceLb.toFixed(2)} lb</TableCell>
                  <TableCell>{a.actionTaken}</TableCell>
                  <TableCell>{a.verifiedBy}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </FluentProvider>
  );
};
