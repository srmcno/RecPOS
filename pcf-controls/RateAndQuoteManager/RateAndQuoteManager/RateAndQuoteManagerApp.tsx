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
  PayoutRateRecord,
  RateStatus,
  createHostAction,
  evaluateMarginSpread,
} from "@recpos/shared-core";

export interface RateAndQuoteManagerProps {
  facilityCode: string;
  currentUserName: string;
  rates: PayoutRateRecord[];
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
  actions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
});

export const RateAndQuoteManagerApp: React.FC<RateAndQuoteManagerProps> = (props) => {
  const styles = useStyles();
  const [buyerName, setBuyerName] = React.useState<string>("Red River Scrap & Aluminum");
  const [buyerQuoteText, setBuyerQuoteText] = React.useState<string>("0.56");
  const [buyerQuoteRef, setBuyerQuoteRef] = React.useState<string>("");
  const [proposedRateText, setProposedRateText] = React.useState<string>("0.40");
  const [effectiveDate, setEffectiveDate] = React.useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [suspensionReason, setSuspensionReason] = React.useState<string>("");
  const [notice, setNotice] = React.useState<string>("");

  const buyerQuote = Number.parseFloat(buyerQuoteText) || 0;
  const proposedRate = Number.parseFloat(proposedRateText) || 0;
  const marginEval = React.useMemo(
    () => evaluateMarginSpread(buyerQuote, proposedRate, 0.1),
    [buyerQuote, proposedRate]
  );

  const publishRate = (status: RateStatus): void => {
    const newRate: PayoutRateRecord = {
      id: `RATE-${props.facilityCode}-${Date.now()}`,
      facilityCode: props.facilityCode,
      payoutRatePerLb: proposedRate,
      effectiveDateTime: `${effectiveDate}T08:00:00Z`,
      status,
      suspensionReason:
        status === "Suspended"
          ? suspensionReason.trim() || "Purchasing suspended due to downstream aluminum pricing."
          : undefined,
      buyerName: buyerName.trim() || "Downstream Buyer",
      buyerQuotePerLb: buyerQuote,
      buyerQuoteDate: new Date().toISOString().slice(0, 10),
      buyerQuoteReference: buyerQuoteRef.trim(),
      approvedBy: props.currentUserName,
      createdDateTime: new Date().toISOString(),
    };
    props.onEmitAction(JSON.stringify(createHostAction("PUBLISH_RATE", newRate)));
    setNotice(
      status === "Suspended"
        ? "Purchasing SUSPENDED — signage and POS stations will immediately lock payouts."
        : `Published new ${status} payout rate of $${proposedRate.toFixed(2)}/lb effective ${effectiveDate}.`
    );
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <Title2>Payout Rate Governance &amp; Downstream Buyer Quotes</Title2>

        {notice && (
          <MessageBar intent="success">
            <MessageBarBody>{notice}</MessageBarBody>
          </MessageBar>
        )}

        <div className={styles.gridTwo}>
          <Card className={styles.card}>
            <Title3>Publish Rate or Suspend Purchasing</Title3>
            <div className={styles.field}>
              <Text weight="semibold">Downstream Scrap Processor / Buyer Name *</Text>
              <Input value={buyerName} onChange={(_, d) => setBuyerName(d.value)} />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Confirmed Written / Same-Day Buyer Quote ($/lb) *</Text>
              <Input
                type="number"
                step="0.01"
                value={buyerQuoteText}
                onChange={(_, d) => setBuyerQuoteText(d.value)}
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Buyer Quote Reference #</Text>
              <Input
                value={buyerQuoteRef}
                onChange={(_, d) => setBuyerQuoteRef(d.value)}
                placeholder="e.g. QUOTE-RR-20261208"
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Proposed Public Customer Payout Rate ($/lb) *</Text>
              <Input
                type="number"
                step="0.01"
                value={proposedRateText}
                onChange={(_, d) => setProposedRateText(d.value)}
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Effective Date *</Text>
              <Input
                type="date"
                value={effectiveDate}
                onChange={(_, d) => setEffectiveDate(d.value)}
              />
            </div>

            <MessageBar
              intent={
                marginEval.status === "Healthy"
                  ? "success"
                  : marginEval.status === "Tight"
                    ? "warning"
                    : "error"
              }
            >
              <MessageBarBody>
                <MessageBarTitle>
                  Gross Spread: ${marginEval.grossSpreadPerLb.toFixed(2)}/lb (
                  {marginEval.grossMarginPct.toFixed(1)}%) — {marginEval.status}
                </MessageBarTitle>
                {marginEval.recommendation}
              </MessageBarBody>
            </MessageBar>

            <div className={styles.field}>
              <Text weight="semibold">Suspension Reason (if pausing purchasing)</Text>
              <Textarea
                value={suspensionReason}
                onChange={(_, d) => setSuspensionReason(d.value)}
                placeholder="Required if suspending purchasing due to market price drop..."
              />
            </div>

            <div className={styles.actions}>
              <Button
                appearance="primary"
                disabled={buyerQuote <= 0 || proposedRate <= 0}
                onClick={() => publishRate("Active")}
              >
                Publish Active Rate (${proposedRate.toFixed(2)}/lb)
              </Button>
              <Button appearance="secondary" onClick={() => publishRate("Suspended")}>
                Suspend Public Purchasing
              </Button>
            </div>
          </Card>

          <Card className={styles.card}>
            <Title3>Rate &amp; Quote Audit History ({props.rates.length})</Title3>
            <Table size="small">
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Effective</TableHeaderCell>
                  <TableHeaderCell>Payout</TableHeaderCell>
                  <TableHeaderCell>Buyer Quote</TableHeaderCell>
                  <TableHeaderCell>Spread</TableHeaderCell>
                  <TableHeaderCell>Approved By</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {props.rates.map((r) => {
                  const spread = r.buyerQuotePerLb - r.payoutRatePerLb;
                  return (
                    <TableRow key={r.id}>
                      <TableCell>
                        <Badge
                          appearance="filled"
                          color={
                            r.status === "Active"
                              ? "success"
                              : r.status === "Suspended"
                                ? "danger"
                                : "subtle"
                          }
                        >
                          {r.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{r.effectiveDateTime.slice(0, 10)}</TableCell>
                      <TableCell>${r.payoutRatePerLb.toFixed(2)}/lb</TableCell>
                      <TableCell>
                        ${r.buyerQuotePerLb.toFixed(2)}/lb ({r.buyerName})
                      </TableCell>
                      <TableCell>${spread.toFixed(2)}/lb</TableCell>
                      <TableCell>{r.approvedBy}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </div>
      </div>
    </FluentProvider>
  );
};
