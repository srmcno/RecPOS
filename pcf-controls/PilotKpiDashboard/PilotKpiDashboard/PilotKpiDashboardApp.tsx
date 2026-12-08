import * as React from "react";
import {
  Badge,
  Button,
  Card,
  FluentProvider,
  Tab,
  TabList,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Title2,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  AluminumShipmentRecord,
  CanTransactionRecord,
  DailyReconciliationRecord,
  KpiPeriodType,
  OperatingCostRecord,
  computePilotKpis,
  createHostAction,
} from "@recpos/shared-core";

export interface PilotKpiDashboardProps {
  facilityName: string;
  transactions: CanTransactionRecord[];
  shipments: AluminumShipmentRecord[];
  operatingCosts: OperatingCostRecord[];
  reconciliations: DailyReconciliationRecord[];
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
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
    gap: "12px",
  },
  kpiCard: {
    padding: "14px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  contribHero: {
    padding: "18px 22px",
    backgroundColor: "#0f2942",
    color: "#ffffff",
    borderRadius: tokens.borderRadiusLarge,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
  },
  card: {
    padding: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
});

function filterByPeriod<T>(
  items: T[],
  getDateStr: (item: T) => string,
  period: KpiPeriodType
): T[] {
  const daysMap: Record<KpiPeriodType, number> = {
    daily: 1,
    weekly: 7,
    monthly: 30,
    pilot90: 90,
  };
  const cutoff = Date.now() - daysMap[period] * 24 * 60 * 60 * 1000;
  const filtered = items.filter((item) => {
    const ms = new Date(getDateStr(item)).getTime();
    return Number.isFinite(ms) ? ms >= cutoff : true;
  });
  return filtered.length > 0 ? filtered : items;
}

export const PilotKpiDashboardApp: React.FC<PilotKpiDashboardProps> = (props) => {
  const styles = useStyles();
  const [period, setPeriod] = React.useState<KpiPeriodType>("monthly");

  const kpi = React.useMemo(() => {
    const txns = filterByPeriod(props.transactions, (t) => t.transactionDateTime, period);
    const shps = filterByPeriod(props.shipments, (s) => s.shipmentDate, period);
    const recs = filterByPeriod(props.reconciliations, (r) => r.operatingDate, period);
    const labelMap: Record<KpiPeriodType, string> = {
      daily: "Daily Operational Report",
      weekly: "Weekly Summary Report",
      monthly: "Monthly Performance Report",
      pilot90: "90-Day Pilot Evaluation",
    };
    return computePilotKpis({
      periodLabel: labelMap[period],
      periodType: period,
      transactions: txns,
      shipments: shps,
      operatingCosts: props.operatingCosts,
      reconciliations: recs,
    });
  }, [period, props.transactions, props.shipments, props.operatingCosts, props.reconciliations]);

  const handleExportCsv = (): void => {
    const rows = [
      ["Metric", "Value"],
      ["Period", kpi.periodLabel],
      ["Pounds Purchased (lb)", kpi.poundsPurchased.toFixed(2)],
      ["Customer Payouts ($)", kpi.totalCustomerPayouts.toFixed(2)],
      ["Purchase Cost per lb ($)", kpi.purchaseCostPerLb.toFixed(2)],
      ["Sale Price per lb ($)", kpi.salePricePerLb.toFixed(2)],
      ["Gross Margin per lb ($)", kpi.grossMarginPerLb.toFixed(2)],
      ["Transportation Cost per lb ($)", kpi.transportationCostPerLb.toFixed(2)],
      ["Labor Cost per lb ($)", kpi.laborCostPerLb.toFixed(2)],
      ["Contamination Rate (%)", kpi.contaminationRatePct.toFixed(1)],
      ["Cash Variance ($)", kpi.totalCashVariance.toFixed(2)],
      ["Inventory Variance (lb)", kpi.inventoryVarianceLb.toFixed(2)],
      ["Net Program Contribution ($)", kpi.netProgramContribution.toFixed(2)],
      ["Paid Customers", String(kpi.paidCustomerCount)],
      ["Rejected Loads", String(kpi.rejectedLoadCount)],
      ["Inventory Awaiting Shipment (lb)", kpi.inventoryAwaitingShipmentLb.toFixed(2)],
      ["Average Wait Time (min)", kpi.averageWaitTimeMinutes.toFixed(1)],
      ["Scale Photo Compliance (%)", kpi.photoComplianceRatePct.toFixed(1)],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RecPOS-KPI-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    props.onEmitAction(
      JSON.stringify(createHostAction("EXPORT_KPI_CSV", { period, report: kpi }))
    );
  };

  const isPositiveNet = kpi.netProgramContribution >= 0;

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <div className={styles.header}>
          <div>
            <Title2>{props.facilityName} — KPI &amp; Pilot Command Center</Title2>
            <Text size={200}>{kpi.periodLabel}</Text>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <TabList
              selectedValue={period}
              onTabSelect={(_, d) => setPeriod(d.value as KpiPeriodType)}
            >
              <Tab value="daily">Daily</Tab>
              <Tab value="weekly">Weekly</Tab>
              <Tab value="monthly">Monthly</Tab>
              <Tab value="pilot90">90-Day Pilot</Tab>
            </TabList>
            <Button appearance="primary" onClick={handleExportCsv}>
              Export CSV Report
            </Button>
          </div>
        </div>

        {/* Primary Financial Hero: Net Program Contribution */}
        <div className={styles.contribHero}>
          <div>
            <Text size={300} style={{ color: "#9ec5e6", display: "block" }}>
              Primary Financial Measure: Net Program Contribution
            </Text>
            <Text size={200} style={{ color: "#cbd5e1" }}>
              Sales Revenue (${kpi.aluminumSalesRevenue.toFixed(2)}) − Payouts ($
              {kpi.totalCustomerPayouts.toFixed(2)}) − Transport ($
              {kpi.transportationCost.toFixed(2)}) − Labor (${kpi.incrementalLaborCost.toFixed(2)})
              − Supplies (${kpi.suppliesCost.toFixed(2)}) − Equip/Txn ($
              {kpi.equipmentAndTransactionCosts.toFixed(2)})
            </Text>
          </div>
          <div style={{ textAlign: "right" }}>
            <Title2
              style={{
                color: isPositiveNet ? "#4ade80" : "#f87171",
                fontSize: "34px",
                display: "block",
              }}
            >
              {isPositiveNet ? "+" : "-"}${Math.abs(kpi.netProgramContribution).toFixed(2)}
            </Title2>
            <Badge appearance="filled" color={isPositiveNet ? "success" : "danger"}>
              {isPositiveNet ? "Profitable / Cost-Neutral" : "Operating Deficit"}
            </Badge>
          </div>
        </div>

        {/* All 10 Specification KPIs */}
        <div className={styles.kpiGrid}>
          <Card className={styles.kpiCard}>
            <Text size={200}>1. Pounds Purchased</Text>
            <Title3>{kpi.poundsPurchased.toFixed(1)} lb</Title3>
            <Text size={200}>Avg {kpi.averagePoundsPerTransaction.toFixed(1)} lb / customer</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>2. Purchase Cost / lb</Text>
            <Title3>${kpi.purchaseCostPerLb.toFixed(2)}/lb</Title3>
            <Text size={200}>Total Paid: ${kpi.totalCustomerPayouts.toFixed(2)}</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>3. Sale Price / lb</Text>
            <Title3>${kpi.salePricePerLb.toFixed(2)}/lb</Title3>
            <Text size={200}>Shipped: {kpi.poundsShipped.toFixed(1)} lb</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>4. Gross Margin / lb</Text>
            <Title3 style={{ color: kpi.grossMarginPerLb > 0 ? "#107c10" : "#c50f1f" }}>
              ${kpi.grossMarginPerLb.toFixed(2)}/lb
            </Title3>
            <Text size={200}>Downstream spread</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>5. Transportation / lb</Text>
            <Title3>${kpi.transportationCostPerLb.toFixed(2)}/lb</Title3>
            <Text size={200}>Total: ${kpi.transportationCost.toFixed(2)}</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>6. Labor Cost / lb</Text>
            <Title3>${kpi.laborCostPerLb.toFixed(2)}/lb</Title3>
            <Text size={200}>Total: ${kpi.incrementalLaborCost.toFixed(2)}</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>7. Contamination Rate</Text>
            <Title3>{kpi.contaminationRatePct.toFixed(1)}%</Title3>
            <Text size={200}>Rejected Loads: {kpi.rejectedLoadCount}</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>8. Cash Variance</Text>
            <Title3 style={{ color: Math.abs(kpi.totalCashVariance) > 0 ? "#c50f1f" : "#107c10" }}>
              ${kpi.totalCashVariance.toFixed(2)}
            </Title3>
            <Text size={200}>Kiosk reconciliation</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>9. Inventory Variance</Text>
            <Title3>{kpi.inventoryVarianceLb.toFixed(1)} lb</Title3>
            <Text size={200}>Awaiting Shipment: {kpi.inventoryAwaitingShipmentLb.toFixed(1)} lb</Text>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>10. Pilot Quality &amp; Wait</Text>
            <Title3>{kpi.averageWaitTimeMinutes.toFixed(1)} min</Title3>
            <Text size={200}>
              Photo Compliance: {kpi.photoComplianceRatePct.toFixed(0)}% | Dup Plates:{" "}
              {kpi.duplicatePlateFlagCount}
            </Text>
          </Card>
        </div>

        {/* Pilot Evaluation Summary Table */}
        <Card className={styles.card}>
          <Title3>Durant 90-Day Pilot Evaluation Scorecard</Title3>
          <Table size="small">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Operational Dimension</TableHeaderCell>
                <TableHeaderCell>Observed Pilot Result</TableHeaderCell>
                <TableHeaderCell>Control / Health Status</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Community Participation</TableCell>
                <TableCell>
                  {kpi.paidCustomerCount} paid transactions ({kpi.transactionCount} total visits)
                </TableCell>
                <TableCell>
                  <Badge appearance="tint" color="informative">
                    Tracking
                  </Badge>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Scale Photo &amp; Record Accuracy</TableCell>
                <TableCell>{kpi.photoComplianceRatePct.toFixed(1)}% photo compliance</TableCell>
                <TableCell>
                  <Badge
                    appearance="filled"
                    color={kpi.photoComplianceRatePct === 100 ? "success" : "danger"}
                  >
                    {kpi.photoComplianceRatePct === 100 ? "100% Compliant" : "Action Needed"}
                  </Badge>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Cash Kiosk Controls</TableCell>
                <TableCell>Cumulative Variance: ${kpi.totalCashVariance.toFixed(2)}</TableCell>
                <TableCell>
                  <Badge
                    appearance="filled"
                    color={Math.abs(kpi.totalCashVariance) < 0.01 ? "success" : "danger"}
                  >
                    {Math.abs(kpi.totalCashVariance) < 0.01 ? "Balanced" : "Variance Detected"}
                  </Badge>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Gross &amp; Net Program Margin</TableCell>
                <TableCell>
                  Spread ${kpi.grossMarginPerLb.toFixed(2)}/lb | Net $
                  {kpi.netProgramContribution.toFixed(2)}
                </TableCell>
                <TableCell>
                  <Badge appearance="filled" color={isPositiveNet ? "success" : "warning"}>
                    {isPositiveNet ? "Sustainable" : "Review Payout Rate"}
                  </Badge>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Card>
      </div>
    </FluentProvider>
  );
};
