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
  Title2,
  Title3,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  AluminumShipmentRecord,
  CanTransactionRecord,
  OperatingCostCategory,
  OperatingCostRecord,
  ShipmentStatus,
  calculateInventoryVariance,
  createHostAction,
  roundCurrency,
  roundWeight,
} from "@recpos/shared-core";

export interface InventoryShipmentTrackerProps {
  facilityCode: string;
  currentUserName: string;
  transactions: CanTransactionRecord[];
  shipments: AluminumShipmentRecord[];
  operatingCosts: OperatingCostRecord[];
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
  kpiRow: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: "12px",
  },
  kpiCard: {
    padding: "14px",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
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
    gap: "10px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
});

export const InventoryShipmentTrackerApp: React.FC<InventoryShipmentTrackerProps> = (props) => {
  const styles = useStyles();

  // Shipment form state
  const [buyerName, setBuyerName] = React.useState<string>("Red River Scrap & Aluminum");
  const [shippedWeightText, setShippedWeightText] = React.useState<string>("");
  const [salePriceText, setSalePriceText] = React.useState<string>("0.56");
  const [haulingCostText, setHaulingCostText] = React.useState<string>("45.00");
  const [scaleTicket, setScaleTicket] = React.useState<string>("");
  const [lotStatus, setLotStatus] = React.useState<ShipmentStatus>("Settled");

  // Physical on-hand inventory check
  const [physicalOnHandText, setPhysicalOnHandText] = React.useState<string>("");

  // Operating Cost form state
  const [periodMonth, setPeriodMonth] = React.useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [costCategory, setCostCategory] =
    React.useState<OperatingCostCategory>("IncrementalLabor");
  const [costAmountText, setCostAmountText] = React.useState<string>("");
  const [costDesc, setCostDesc] = React.useState<string>("");
  const [notice, setNotice] = React.useState<string>("");

  const purchasedLb = React.useMemo(
    () =>
      roundWeight(
        props.transactions
          .filter((t) => t.paymentStatus === "Paid")
          .reduce((sum, t) => sum + t.netPayableWeightLb, 0)
      ),
    [props.transactions]
  );

  const shippedLb = React.useMemo(
    () =>
      roundWeight(
        props.shipments
          .filter((s) => s.lotStatus !== "AwaitingShipment")
          .reduce((sum, s) => sum + s.shippedWeightLb, 0)
      ),
    [props.shipments]
  );

  const expectedAwaitingLb = Math.max(0, roundWeight(purchasedLb - shippedLb));
  const physicalOnHandLb =
    physicalOnHandText.trim().length > 0
      ? Number.parseFloat(physicalOnHandText) || 0
      : expectedAwaitingLb;
  const invVariance = React.useMemo(
    () => calculateInventoryVariance(purchasedLb, shippedLb, physicalOnHandLb),
    [purchasedLb, shippedLb, physicalOnHandLb]
  );

  const totalRevenue = roundCurrency(
    props.shipments.reduce((s, x) => s + x.grossSalesRevenue, 0)
  );

  const handleAddShipment = (): void => {
    const wt = Number.parseFloat(shippedWeightText) || 0;
    const price = Number.parseFloat(salePriceText) || 0;
    const haul = Number.parseFloat(haulingCostText) || 0;
    if (wt <= 0 || price <= 0) return;

    const record: AluminumShipmentRecord = {
      id: `SHP-${props.facilityCode}-${Date.now()}`,
      facilityCode: props.facilityCode,
      shipmentDate: new Date().toISOString().slice(0, 10),
      buyerName: buyerName.trim() || "Downstream Buyer",
      shippedWeightLb: roundWeight(wt),
      salePricePerLb: roundCurrency(price),
      grossSalesRevenue: roundCurrency(wt * price),
      haulingCost: roundCurrency(haul),
      scaleTicketReference: scaleTicket.trim(),
      lotStatus,
    };
    props.onEmitAction(JSON.stringify(createHostAction("ADD_SHIPMENT", record)));
    setNotice(
      `Recorded shipment ${record.id} (${record.shippedWeightLb.toFixed(1)} lb @ $${record.salePricePerLb.toFixed(2)}/lb = $${record.grossSalesRevenue.toFixed(2)}).`
    );
    setShippedWeightText("");
    setScaleTicket("");
  };

  const handleAddCost = (): void => {
    const amount = Number.parseFloat(costAmountText) || 0;
    if (amount <= 0 || !costDesc.trim()) return;
    const record: OperatingCostRecord = {
      id: `COST-${props.facilityCode}-${Date.now()}`,
      facilityCode: props.facilityCode,
      periodMonth,
      category: costCategory,
      amount: roundCurrency(amount),
      vendorOrDescription: costDesc.trim(),
      recordedBy: props.currentUserName,
    };
    props.onEmitAction(JSON.stringify(createHostAction("ADD_OPERATING_COST", record)));
    setNotice(`Logged $${record.amount.toFixed(2)} under ${record.category} (${periodMonth}).`);
    setCostAmountText("");
    setCostDesc("");
  };

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        <Title2>Secured Aluminum Inventory, Shipments &amp; Operating Costs</Title2>

        {notice && (
          <MessageBar intent="success">
            <MessageBarBody>{notice}</MessageBarBody>
          </MessageBar>
        )}

        <div className={styles.kpiRow}>
          <Card className={styles.kpiCard}>
            <Text size={200}>Total Purchased Weight</Text>
            <Title3>{purchasedLb.toFixed(1)} lb</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Total Shipped Weight</Text>
            <Title3>{shippedLb.toFixed(1)} lb</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Expected Awaiting Shipment</Text>
            <Title3>{expectedAwaitingLb.toFixed(1)} lb</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Gross Resale Revenue</Text>
            <Title3>${totalRevenue.toFixed(2)}</Title3>
          </Card>
          <Card className={styles.kpiCard}>
            <Text size={200}>Inventory Variance</Text>
            <Title3
              style={{
                color: Math.abs(invVariance.inventoryVarianceLb) > 5 ? "#c50f1f" : "#107c10",
              }}
            >
              {invVariance.inventoryVarianceLb > 0 ? "+" : ""}
              {invVariance.inventoryVarianceLb.toFixed(1)} lb ({invVariance.variancePct.toFixed(1)}
              %)
            </Title3>
          </Card>
        </div>

        <div className={styles.gridTwo}>
          {/* Record Downstream Shipment */}
          <Card className={styles.card}>
            <Title3>Record Downstream Aluminum Shipment / Sale</Title3>
            <div className={styles.field}>
              <Text weight="semibold">Scrap Processor / Buyer *</Text>
              <Input value={buyerName} onChange={(_, d) => setBuyerName(d.value)} />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Shipped Weight (lb) *</Text>
              <Input
                type="number"
                step="0.5"
                value={shippedWeightText}
                onChange={(_, d) => setShippedWeightText(d.value)}
                placeholder="e.g. 1200"
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Confirmed Sale Price ($/lb) *</Text>
              <Input
                type="number"
                step="0.01"
                value={salePriceText}
                onChange={(_, d) => setSalePriceText(d.value)}
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Hauling / Transportation Cost ($)</Text>
              <Input
                type="number"
                step="0.01"
                value={haulingCostText}
                onChange={(_, d) => setHaulingCostText(d.value)}
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Processor Scale Ticket Reference</Text>
              <Input
                value={scaleTicket}
                onChange={(_, d) => setScaleTicket(d.value)}
                placeholder="e.g. RR-ST-99104"
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Lot Status</Text>
              <Select
                value={lotStatus}
                onChange={(_, d) => setLotStatus(d.value as ShipmentStatus)}
              >
                <option value="AwaitingShipment">Awaiting Shipment</option>
                <option value="InTransit">In Transit</option>
                <option value="Settled">Settled (Revenue Confirmed)</option>
              </Select>
            </div>
            <Button
              appearance="primary"
              disabled={(Number.parseFloat(shippedWeightText) || 0) <= 0}
              onClick={handleAddShipment}
            >
              Save Aluminum Shipment
            </Button>
          </Card>

          {/* Operating Cost Entry + Physical Inventory Check */}
          <Card className={styles.card}>
            <Title3>Record Monthly Program Operating Cost</Title3>
            <div className={styles.field}>
              <Text weight="semibold">Accounting Period (YYYY-MM)</Text>
              <Input value={periodMonth} onChange={(_, d) => setPeriodMonth(d.value)} />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Cost Category (Net Contribution Model)</Text>
              <Select
                value={costCategory}
                onChange={(_, d) => setCostCategory(d.value as OperatingCostCategory)}
              >
                <option value="Transportation">Transportation / Hauling</option>
                <option value="IncrementalLabor">Incremental Labor</option>
                <option value="Supplies">Supplies (Labels, Receipt Rolls, Magnets)</option>
                <option value="Equipment">Equipment (Scale, Bins, Storage)</option>
                <option value="TransactionCosts">Kiosk / Transaction Costs</option>
                <option value="Other">Other Program Cost</option>
              </Select>
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Amount ($) *</Text>
              <Input
                type="number"
                step="0.01"
                value={costAmountText}
                onChange={(_, d) => setCostAmountText(d.value)}
                placeholder="0.00"
              />
            </div>
            <div className={styles.field}>
              <Text weight="semibold">Vendor / Description *</Text>
              <Input
                value={costDesc}
                onChange={(_, d) => setCostDesc(d.value)}
                placeholder="e.g. Pilot attendant overtime hours"
              />
            </div>
            <Button
              appearance="primary"
              disabled={(Number.parseFloat(costAmountText) || 0) <= 0 || !costDesc.trim()}
              onClick={handleAddCost}
            >
              Add Operating Cost
            </Button>

            <div className={styles.field} style={{ marginTop: "8px" }}>
              <Text weight="semibold">Physical Secured Inventory Count Check (lb)</Text>
              <Input
                type="number"
                step="0.5"
                value={physicalOnHandText}
                onChange={(_, d) => setPhysicalOnHandText(d.value)}
                placeholder={`Expected: ${expectedAwaitingLb.toFixed(1)} lb`}
              />
            </div>
          </Card>
        </div>

        <Card className={styles.card}>
          <Title3>Shipment &amp; Resale History ({props.shipments.length})</Title3>
          <Table size="small">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Buyer</TableHeaderCell>
                <TableHeaderCell>Weight</TableHeaderCell>
                <TableHeaderCell>Sale $/lb</TableHeaderCell>
                <TableHeaderCell>Gross Revenue</TableHeaderCell>
                <TableHeaderCell>Hauling</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.shipments.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.shipmentDate}</TableCell>
                  <TableCell>{s.buyerName}</TableCell>
                  <TableCell>{s.shippedWeightLb.toFixed(1)} lb</TableCell>
                  <TableCell>${s.salePricePerLb.toFixed(2)}</TableCell>
                  <TableCell>${s.grossSalesRevenue.toFixed(2)}</TableCell>
                  <TableCell>${s.haulingCost.toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge
                      appearance="tint"
                      color={s.lotStatus === "Settled" ? "success" : "informative"}
                    >
                      {s.lotStatus}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </FluentProvider>
  );
};
