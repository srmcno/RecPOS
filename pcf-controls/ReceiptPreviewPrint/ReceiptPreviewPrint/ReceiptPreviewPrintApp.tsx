import * as React from "react";
import {
  Badge,
  Button,
  Card,
  Divider,
  FluentProvider,
  MessageBar,
  MessageBarBody,
  Text,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  ReceiptData,
  createHostAction,
  formatReceiptHtml,
  formatReceiptText,
} from "@recpos/shared-core";

export interface ReceiptPreviewPrintProps {
  receipt: ReceiptData;
  onEmitAction: (receiptHtml: string, actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    padding: "20px",
    backgroundColor: tokens.colorNeutralBackground2,
    minHeight: "100%",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
  },
  paper: {
    width: "100%",
    maxWidth: "380px",
    backgroundColor: "#ffffff",
    padding: "24px",
    border: "1px dashed #666",
    fontFamily: "Consolas, 'Courier New', monospace",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  center: {
    textAlign: "center",
  },
  line: {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    fontSize: "13px",
  },
  totalLine: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "20px",
    fontWeight: 700,
    paddingTop: "6px",
  },
  actions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    justifyContent: "center",
  },
});

export const ReceiptPreviewPrintApp: React.FC<ReceiptPreviewPrintProps> = (props) => {
  const styles = useStyles();
  const [notice, setNotice] = React.useState<string>("");
  const html = React.useMemo(() => formatReceiptHtml(props.receipt), [props.receipt]);
  const plainText = React.useMemo(() => formatReceiptText(props.receipt), [props.receipt]);

  const dt = new Date(props.receipt.transactionDateTime);
  const displayDate = Number.isNaN(dt.getTime())
    ? props.receipt.transactionDateTime
    : dt.toLocaleString("en-US");

  const handlePrint = (): void => {
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (win) {
      win.focus();
      win.print();
    } else {
      window.print();
    }
    setNotice(`Receipt ${props.receipt.transactionNumber} sent to printer.`);
    props.onEmitAction(
      html,
      JSON.stringify(
        createHostAction("RECEIPT_PRINTED", {
          transactionNumber: props.receipt.transactionNumber,
        })
      )
    );
  };

  const handleCopyText = (): void => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(plainText);
      setNotice("Plain-text receipt copied to clipboard.");
    }
  };

  const handleDone = (): void => {
    props.onEmitAction(
      html,
      JSON.stringify(
        createHostAction("RECEIPT_DONE", {
          transactionNumber: props.receipt.transactionNumber,
        })
      )
    );
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <Card className={styles.paper}>
          <div className={styles.center}>
            <Title3>{props.receipt.facilityName}</Title3>
            <Text size={200} style={{ display: "block" }}>
              ALUMINUM CAN PURCHASING RECEIPT
            </Text>
          </div>
          <Divider />
          <div className={styles.line}>
            <span>Transaction #</span>
            <strong>{props.receipt.transactionNumber}</strong>
          </div>
          <div className={styles.line}>
            <span>Date &amp; Time</span>
            <span>{displayDate}</span>
          </div>
          <div className={styles.line}>
            <span>Customer</span>
            <span>{props.receipt.customerName}</span>
          </div>
          <div className={styles.line}>
            <span>Receiving Bin</span>
            <span>{props.receipt.binNumber}</span>
          </div>
          <Divider />
          <div className={styles.line}>
            <span>Gross Weight</span>
            <span>{props.receipt.grossWeightLb.toFixed(2)} lb</span>
          </div>
          <div className={styles.line}>
            <span>Bin Tare Weight</span>
            <span>-{props.receipt.binTareWeightLb.toFixed(2)} lb</span>
          </div>
          <div className={styles.line}>
            <strong>Net Payable Weight</strong>
            <strong>{props.receipt.netPayableWeightLb.toFixed(2)} lb</strong>
          </div>
          <div className={styles.line}>
            <span>Price per Pound</span>
            <span>${props.receipt.payoutRatePerLb.toFixed(2)}/lb</span>
          </div>
          <Divider />
          <div className={styles.totalLine}>
            <span>TOTAL PAYMENT</span>
            <span>${props.receipt.totalPayment.toFixed(2)}</span>
          </div>
          {props.receipt.hasSupervisorOverride && (
            <div className={styles.center}>
              <Badge appearance="filled" color="warning">
                Supervisor Authorized Adjustment
              </Badge>
            </div>
          )}
          <Divider />
          <div className={styles.line}>
            <span>Attendant</span>
            <span>{props.receipt.employeeName}</span>
          </div>
          <div className={styles.center} style={{ marginTop: "6px" }}>
            <Text size={200}>Thank you for recycling with us!</Text>
          </div>
        </Card>

        {notice && (
          <MessageBar intent="success">
            <MessageBarBody>{notice}</MessageBarBody>
          </MessageBar>
        )}

        <div className={styles.actions}>
          <Button appearance="primary" onClick={handlePrint}>
            Print Customer Receipt
          </Button>
          <Button appearance="secondary" onClick={handleCopyText}>
            Copy Plain Text
          </Button>
          <Button appearance="subtle" onClick={handleDone}>
            Return to POS Station
          </Button>
        </div>
      </div>
    </FluentProvider>
  );
};
