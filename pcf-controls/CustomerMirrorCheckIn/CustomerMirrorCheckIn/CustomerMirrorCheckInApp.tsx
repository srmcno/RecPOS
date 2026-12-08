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
  Text,
  Title2,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  CanTransactionRecord,
  CustomerQueueEntry,
  PayoutRateRecord,
  createHostAction,
  normalizeLicensePlate,
} from "@recpos/shared-core";

export interface CustomerMirrorCheckInProps {
  facilityName: string;
  activeRate: PayoutRateRecord;
  activeTransaction?: CanTransactionRecord;
  queue: CustomerQueueEntry[];
  onEmitAction: (actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    padding: "20px",
    backgroundColor: tokens.colorNeutralBackground2,
    minHeight: "100%",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
    gap: "16px",
  },
  card: {
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  mirrorBanner: {
    backgroundColor: "#0f2942",
    color: "#ffffff",
    padding: "20px",
    borderRadius: tokens.borderRadiusLarge,
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: "16px",
  },
  payoutLine: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderTop: "1px solid rgba(255,255,255,0.25)",
    paddingTop: "12px",
    marginTop: "6px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
});

export const CustomerMirrorCheckInApp: React.FC<CustomerMirrorCheckInProps> = (props) => {
  const styles = useStyles();
  const [customerName, setCustomerName] = React.useState<string>("");
  const [plate, setPlate] = React.useState<string>("");
  const [privacyAccepted, setPrivacyAccepted] = React.useState<boolean>(false);
  const [confirmation, setConfirmation] = React.useState<string>("");

  const canCheckIn =
    props.activeRate.status === "Active" &&
    customerName.trim().length > 0 &&
    normalizeLicensePlate(plate).length > 0 &&
    privacyAccepted;

  const handleCheckIn = (): void => {
    if (!canCheckIn) return;
    const normalized = normalizeLicensePlate(plate);
    const payload = {
      customerName: customerName.trim(),
      vehicleLicensePlate: normalized,
      checkedInAt: new Date().toISOString(),
      privacyAcknowledged: true,
    };
    props.onEmitAction(JSON.stringify(createHostAction("CUSTOMER_CHECKIN", payload)));
    setConfirmation(`Checked in ${customerName.trim()} (${normalized}). Please wait for your bin.`);
    setCustomerName("");
    setPlate("");
    setPrivacyAccepted(false);
  };

  const txn = props.activeTransaction;

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <div className={styles.row}>
          <Title2>{props.facilityName} — Customer Display</Title2>
          <Badge
            appearance="filled"
            color={props.activeRate.status === "Active" ? "success" : "danger"}
            size="large"
          >
            {props.activeRate.status === "Active"
              ? `Today's Rate: $${props.activeRate.payoutRatePerLb.toFixed(2)}/lb`
              : "Purchasing Suspended"}
          </Badge>
        </div>

        <div className={styles.grid}>
          {/* Live Scale Weight & Payout Mirror */}
          <Card className={styles.card}>
            <Title3>Live Scale &amp; Payout Verification</Title3>
            {txn ? (
              <div className={styles.mirrorBanner}>
                <Text size={300} style={{ color: "#9ec5e6" }}>
                  Transaction {txn.transactionNumber} — {txn.customerName}
                </Text>
                <div className={styles.row}>
                  <span>Receiving Bin ({txn.binNumber}) Gross Weight</span>
                  <strong>{txn.grossWeightLb.toFixed(2)} lb</strong>
                </div>
                <div className={styles.row}>
                  <span>Verified Bin Tare Weight</span>
                  <strong>− {txn.binTareWeightLb.toFixed(2)} lb</strong>
                </div>
                <div className={styles.row}>
                  <span>Net Payable Aluminum Weight</span>
                  <strong>{txn.netPayableWeightLb.toFixed(2)} lb</strong>
                </div>
                <div className={styles.row}>
                  <span>Posted Payout Rate</span>
                  <strong>${txn.payoutRatePerLb.toFixed(2)} / lb</strong>
                </div>
                <div className={styles.payoutLine}>
                  <Title3 style={{ color: "#ffffff" }}>Total Cash Payment</Title3>
                  <Title2 style={{ color: "#4ade80", fontSize: "34px" }}>
                    ${txn.finalPayment.toFixed(2)}
                  </Title2>
                </div>
              </div>
            ) : (
              <Text>Waiting for next bin on the platform scale...</Text>
            )}
          </Card>

          {/* Optional Self Check-In Kiosk */}
          <Card className={styles.card}>
            <Title3>Quick Arrival Check-In ({props.queue.length} waiting)</Title3>
            {confirmation && (
              <MessageBar intent="success">
                <MessageBarBody>{confirmation}</MessageBarBody>
              </MessageBar>
            )}
            <div className={styles.field}>
              <Text weight="semibold">Your Full Name</Text>
              <Input
                size="large"
                value={customerName}
                onChange={(_, d) => setCustomerName(d.value)}
                placeholder="Enter your name"
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Vehicle License Plate</Text>
              <Input
                size="large"
                value={plate}
                onChange={(_, d) => setPlate(d.value.toUpperCase())}
                placeholder="Enter license plate"
              />
            </div>
            <Checkbox
              checked={privacyAccepted}
              onChange={(_, d) => setPrivacyAccepted(Boolean(d.checked))}
              label="I acknowledge that my name and plate are recorded strictly for recycling program audit & records-retention compliance."
            />
            <Button appearance="primary" size="large" disabled={!canCheckIn} onClick={handleCheckIn}>
              Check In for Weighing
            </Button>
            <Divider />
            <Text size={200}>
              Waiting queue:{" "}
              {props.queue.length > 0
                ? props.queue.map((q) => q.customerName).join(", ")
                : "No wait — proceed directly to scale station."}
            </Text>
          </Card>
        </div>
      </div>
    </FluentProvider>
  );
};
