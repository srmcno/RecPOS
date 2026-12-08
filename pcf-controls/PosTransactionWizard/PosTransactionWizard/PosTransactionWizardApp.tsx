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
  Select,
  Switch,
  Textarea,
  Title2,
  Title3,
  Text,
  webLightTheme,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import {
  CanTransactionRecord,
  DEFAULT_FACILITY,
  InspectionStatus,
  PayoutRateRecord,
  PROHIBITED_MATERIALS,
  ProhibitedMaterialCode,
  ReceivingBinRecord,
  UserRole,
  calculateTransactionMath,
  createHostAction,
  detectDuplicatePlates,
  generateTransactionNumber,
  normalizeLicensePlate,
  validateTransactionForPayment,
} from "@recpos/shared-core";

export interface PosTransactionWizardProps {
  facilityCode: string;
  facilityName: string;
  currentUserName: string;
  currentUserId: string;
  userRole: UserRole;
  activeRate: PayoutRateRecord;
  bins: ReceivingBinRecord[];
  recentTransactions: CanTransactionRecord[];
  confirmedTransactionNumber?: string;
  onEmitAction: (actionJson: string) => void;
}

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    padding: "16px",
    backgroundColor: tokens.colorNeutralBackground2,
    minHeight: "100%",
    boxSizing: "border-box",
    fontFamily: tokens.fontFamilyBase,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    padding: "16px 20px",
    backgroundColor: "#0f2942",
    color: "#ffffff",
    borderRadius: tokens.borderRadiusLarge,
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  ratePill: {
    backgroundColor: "#107c10",
    color: "#ffffff",
    padding: "8px 16px",
    borderRadius: tokens.borderRadiusMedium,
    fontWeight: 700,
    fontSize: "18px",
  },
  suspendedPill: {
    backgroundColor: "#c50f1f",
    color: "#ffffff",
    padding: "8px 16px",
    borderRadius: tokens.borderRadiusMedium,
    fontWeight: 700,
    fontSize: "16px",
  },
  stepper: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: "8px",
  },
  stepBtn: {
    padding: "10px 12px",
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    cursor: "pointer",
    textAlign: "left",
    fontWeight: 600,
  },
  stepBtnActive: {
    border: `2px solid #005a9e`,
    backgroundColor: "#e6f2fb",
    color: "#004578",
  },
  gridTwo: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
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
  calcBox: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "12px",
    padding: "16px",
    backgroundColor: "#f3f9fd",
    border: "1px solid #b3d6f2",
    borderRadius: tokens.borderRadiusMedium,
  },
  kpiMetric: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  payoutTotal: {
    gridColumn: "1 / -1",
    padding: "14px",
    backgroundColor: "#0f2942",
    color: "#ffffff",
    borderRadius: tokens.borderRadiusMedium,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  checklistGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "8px",
  },
  photoPreview: {
    maxWidth: "100%",
    maxHeight: "220px",
    objectFit: "contain",
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  footerActions: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "8px",
  },
});

const STEPS = [
  "1. Inspection",
  "2. Customer & Bin",
  "3. Weigh & Photo",
  "4. Review & Cash Kiosk",
  "5. Receipt & Storage",
];

export const PosTransactionWizardApp: React.FC<PosTransactionWizardProps> = (props) => {
  const styles = useStyles();
  const [step, setStep] = React.useState<number>(0);
  const [arrivalDateTime, setArrivalDateTime] = React.useState<string>(() =>
    new Date().toISOString()
  );

  // Step 1: Inspection
  const [magnetCheck, setMagnetCheck] = React.useState<boolean>(false);
  const [flaggedMaterials, setFlaggedMaterials] = React.useState<ProhibitedMaterialCode[]>([]);
  const [inspectionStatus, setInspectionStatus] = React.useState<InspectionStatus>("Accepted");
  const [contaminationNotes, setContaminationNotes] = React.useState<string>("");

  // Step 2: Customer & Bin
  const [customerName, setCustomerName] = React.useState<string>("");
  const [licensePlate, setLicensePlate] = React.useState<string>("");
  const activeBins = React.useMemo(
    () => props.bins.filter((b) => b.conditionStatus === "Active"),
    [props.bins]
  );
  const [selectedBinNumber, setSelectedBinNumber] = React.useState<string>(
    activeBins[0]?.binNumber ?? ""
  );

  // Step 3: Weighing & Mandatory Scale Photo
  const [scaleZeroConfirmed, setScaleZeroConfirmed] = React.useState<boolean>(false);
  const [grossWeightText, setGrossWeightText] = React.useState<string>("");
  const [scalePhotoDataUrl, setScalePhotoDataUrl] = React.useState<string>("");

  // Step 4 & 5: Payment & Secured Storage
  const [paymentDispensedConfirmed, setPaymentDispensedConfirmed] = React.useState<boolean>(false);
  const [movedToSecuredStorage, setMovedToSecuredStorage] = React.useState<boolean>(false);
  const [submittedTxnNumber, setSubmittedTxnNumber] = React.useState<string>("");
  const [statusBanner, setStatusBanner] = React.useState<string>("");

  const selectedBin = React.useMemo(
    () => props.bins.find((b) => b.binNumber === selectedBinNumber),
    [props.bins, selectedBinNumber]
  );

  const grossWeightLb = Number.parseFloat(grossWeightText) || 0;
  const binTareLb = selectedBin?.approvedTareWeightLb ?? 0;
  const math = React.useMemo(
    () => calculateTransactionMath(grossWeightLb, binTareLb, props.activeRate.payoutRatePerLb),
    [grossWeightLb, binTareLb, props.activeRate.payoutRatePerLb]
  );

  const duplicateCheck = React.useMemo(
    () =>
      detectDuplicatePlates(
        props.recentTransactions,
        licensePlate,
        new Date(),
        DEFAULT_FACILITY.duplicatePlateWindowHours,
        DEFAULT_FACILITY.duplicatePlateThreshold
      ),
    [props.recentTransactions, licensePlate]
  );

  const validation = React.useMemo(
    () =>
      validateTransactionForPayment({
        customerName,
        vehicleLicensePlate: licensePlate,
        selectedBin,
        activeRate: props.activeRate,
        scaleZeroConfirmed,
        grossWeightLb,
        hasScalePhoto: Boolean(scalePhotoDataUrl),
        inspectionStatus,
        duplicatePlateFlag: duplicateCheck.isFlagged,
        maxSingleTransactionLb: DEFAULT_FACILITY.maxSingleTransactionLb,
      }),
    [
      customerName,
      licensePlate,
      selectedBin,
      props.activeRate,
      scaleZeroConfirmed,
      grossWeightLb,
      scalePhotoDataUrl,
      inspectionStatus,
      duplicateCheck.isFlagged,
    ]
  );

  const toggleMaterial = (code: ProhibitedMaterialCode): void => {
    setFlaggedMaterials((prev) => {
      const next = prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code];
      if (next.length > 0 && inspectionStatus === "Accepted") {
        setInspectionStatus("PartialContaminated");
      } else if (next.length === 0 && inspectionStatus === "PartialContaminated") {
        setInspectionStatus("Accepted");
      }
      return next;
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setScalePhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLogRejectedLoad = (): void => {
    const provisionalRef = generateTransactionNumber(
      props.facilityCode,
      new Date(),
      props.recentTransactions.length + 1
    );
    const payload = {
      provisionalTxnRef: provisionalRef,
      facilityCode: props.facilityCode,
      arrivalDateTime,
      customerName: customerName.trim() || "Walk-In (Rejected)",
      vehicleLicensePlate: normalizeLicensePlate(licensePlate) || "UNRECORDED",
      employeeId: props.currentUserId,
      employeeName: props.currentUserName,
      binNumber: selectedBin?.binNumber ?? "N/A",
      inspectionStatus: "Rejected" as InspectionStatus,
      magnetCheckCompleted: magnetCheck,
      contaminationCategories: flaggedMaterials,
      contaminationNotes: contaminationNotes.trim() || "Material failed initial inspection.",
      scaleZeroConfirmed: false,
      grossWeightLb: 0,
      binTareWeightLb: binTareLb,
      netPayableWeightLb: 0,
      payoutRatePerLb: props.activeRate.payoutRatePerLb,
      calculatedPayment: 0,
      finalPayment: 0,
      paymentStatus: "RejectedNoPay",
      movedToSecuredStorage: false,
    };
    props.onEmitAction(JSON.stringify(createHostAction("COMMIT_TRANSACTION", payload)));
    setStatusBanner(`Rejected load logged (${provisionalRef}). No cash dispensed.`);
    resetForm();
  };

  const handleCommitPayment = (): void => {
    if (!validation.canIssuePayment || !paymentDispensedConfirmed || !selectedBin) return;
    const provisionalRef = generateTransactionNumber(
      props.facilityCode,
      new Date(),
      props.recentTransactions.length + 1
    );
    const nowIso = new Date().toISOString();
    const waitMinutes = Math.max(
      1,
      Math.round((Date.now() - new Date(arrivalDateTime).getTime()) / 60000)
    );
    const payload = {
      provisionalTxnRef: provisionalRef,
      facilityCode: props.facilityCode,
      arrivalDateTime,
      transactionDateTime: nowIso,
      completedDateTime: nowIso,
      customerName: customerName.trim(),
      vehicleLicensePlate: normalizeLicensePlate(licensePlate),
      employeeId: props.currentUserId,
      employeeName: props.currentUserName,
      binNumber: selectedBin.binNumber,
      inspectionStatus,
      magnetCheckCompleted: magnetCheck,
      contaminationCategories: flaggedMaterials,
      contaminationNotes: contaminationNotes.trim(),
      scaleZeroConfirmed,
      grossWeightLb: math.grossWeightLb,
      binTareWeightLb: math.binTareWeightLb,
      netPayableWeightLb: math.netPayableWeightLb,
      payoutRatePerLb: math.payoutRatePerLb,
      calculatedPayment: math.customerPayment,
      finalPayment: math.customerPayment,
      scalePhotoDataUrl,
      paymentStatus: "Paid",
      movedToSecuredStorage,
      duplicatePlateFlag: duplicateCheck.isFlagged,
      waitTimeMinutes: waitMinutes,
    };
    props.onEmitAction(JSON.stringify(createHostAction("COMMIT_TRANSACTION", payload)));
    setSubmittedTxnNumber(props.confirmedTransactionNumber ?? provisionalRef);
    setStatusBanner(`Transaction ${provisionalRef} submitted for server verification & archival.`);
    setStep(4);
  };

  const handleRequestOverride = (): void => {
    const payload = {
      transactionNumber: submittedTxnNumber || "PENDING",
      customerName,
      vehicleLicensePlate: normalizeLicensePlate(licensePlate),
      binNumber: selectedBin?.binNumber ?? "",
      binTareWeightLb: binTareLb,
      payoutRatePerLb: props.activeRate.payoutRatePerLb,
      calculatedPayment: math.customerPayment,
      requestedBy: props.currentUserName,
    };
    props.onEmitAction(JSON.stringify(createHostAction("REQUEST_SUPERVISOR_OVERRIDE", payload)));
  };

  const handleOpenReceipt = (): void => {
    const txnNo = props.confirmedTransactionNumber ?? submittedTxnNumber;
    const payload = {
      facilityName: props.facilityName,
      transactionNumber: txnNo || "DUR-PENDING",
      transactionDateTime: new Date().toISOString(),
      customerName: customerName.trim(),
      binNumber: selectedBin?.binNumber ?? "",
      grossWeightLb: math.grossWeightLb,
      binTareWeightLb: math.binTareWeightLb,
      netPayableWeightLb: math.netPayableWeightLb,
      payoutRatePerLb: math.payoutRatePerLb,
      totalPayment: math.customerPayment,
      employeeName: props.currentUserName,
    };
    props.onEmitAction(JSON.stringify(createHostAction("OPEN_RECEIPT_PREVIEW", payload)));
  };

  const resetForm = (): void => {
    setStep(0);
    setArrivalDateTime(new Date().toISOString());
    setMagnetCheck(false);
    setFlaggedMaterials([]);
    setInspectionStatus("Accepted");
    setContaminationNotes("");
    setCustomerName("");
    setLicensePlate("");
    setScaleZeroConfirmed(false);
    setGrossWeightText("");
    setScalePhotoDataUrl("");
    setPaymentDispensedConfirmed(false);
    setMovedToSecuredStorage(false);
    setSubmittedTxnNumber("");
  };

  const isRateSuspended = props.activeRate.status !== "Active";

  return (
    <FluentProvider theme={webLightTheme}>
      <div className={styles.root}>
        {/* Top Station Bar */}
        <div className={styles.header}>
          <div>
            <Title2 style={{ color: "#ffffff", display: "block" }}>
              {props.facilityName} — Aluminum Can POS
            </Title2>
            <Text size={200} style={{ color: "#d0e4f7" }}>
              Attendant: {props.currentUserName} ({props.userRole.toUpperCase()}) | Facility:{" "}
              {props.facilityCode}
            </Text>
          </div>
          <div className={styles.headerRight}>
            {isRateSuspended ? (
              <div className={styles.suspendedPill}>PURCHASING SUSPENDED</div>
            ) : (
              <div className={styles.ratePill}>
                Posted Rate: ${props.activeRate.payoutRatePerLb.toFixed(2)}/lb
              </div>
            )}
            <Badge appearance="filled" color="informative">
              Effective {props.activeRate.effectiveDateTime.slice(0, 10)}
            </Badge>
          </div>
        </div>

        {isRateSuspended && (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Purchasing Temporarily Suspended</MessageBarTitle>
              {props.activeRate.suspensionReason ??
                "Management has paused purchasing pending downstream market confirmation. Cash payments are locked."}
            </MessageBarBody>
          </MessageBar>
        )}

        {statusBanner && (
          <MessageBar intent="success">
            <MessageBarBody>{statusBanner}</MessageBarBody>
          </MessageBar>
        )}

        {/* Stepper */}
        <div className={styles.stepper}>
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              className={`${styles.stepBtn} ${step === idx ? styles.stepBtnActive : ""}`}
              onClick={() => setStep(idx)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* STEP 0: Initial Inspection */}
        {step === 0 && (
          <Card className={styles.card}>
            <Title3>Step 1 &amp; 2 — Arrival &amp; Initial Material Inspection</Title3>
            <Text size={300}>
              Inspect the load before weighing. Only drained aluminum beverage cans are eligible for
              cash payout. Check any prohibited materials observed:
            </Text>
            <Checkbox
              checked={magnetCheck}
              onChange={(_, d) => setMagnetCheck(Boolean(d.checked))}
              label="Magnet check completed (screened for steel/tin cans)"
            />
            <div className={styles.checklistGrid}>
              {PROHIBITED_MATERIALS.map((item) => (
                <Checkbox
                  key={item.code}
                  checked={flaggedMaterials.includes(item.code)}
                  onChange={() => toggleMaterial(item.code)}
                  label={item.label}
                />
              ))}
            </div>
            <div className={styles.gridTwo}>
              <div className={styles.field}>
                <Text weight="semibold">Inspection Outcome</Text>
                <Select
                  value={inspectionStatus}
                  onChange={(_, d) => setInspectionStatus(d.value as InspectionStatus)}
                >
                  <option value="Accepted">Accepted — Clean Aluminum Beverage Cans</option>
                  <option value="PartialContaminated">
                    Partial — Prohibited Items Removed Before Weighing
                  </option>
                  <option value="Rejected">Rejected — Decline Load (No Payout)</option>
                </Select>
              </div>
              <div className={styles.field}>
                <Text weight="semibold">Contamination / Rejection Notes</Text>
                <Textarea
                  value={contaminationNotes}
                  onChange={(_, d) => setContaminationNotes(d.value)}
                  placeholder="Document any contamination, steel cans, liquids, or unsafe objects..."
                />
              </div>
            </div>
            <div className={styles.footerActions}>
              <Button appearance="secondary" onClick={handleLogRejectedLoad}>
                Log Rejected Load (No Pay)
              </Button>
              <Button
                appearance="primary"
                disabled={inspectionStatus === "Rejected"}
                onClick={() => setStep(1)}
              >
                Continue to Customer &amp; Bin →
              </Button>
            </div>
          </Card>
        )}

        {/* STEP 1: Customer Identification & Receiving Bin */}
        {step === 1 && (
          <Card className={styles.card}>
            <Title3>Step 3 &amp; 4 — Customer Identification &amp; Material Transfer</Title3>
            <div className={styles.gridTwo}>
              <div className={styles.field}>
                <Text weight="semibold">Customer Full Name *</Text>
                <Input
                  size="large"
                  value={customerName}
                  onChange={(_, d) => setCustomerName(d.value)}
                  placeholder="Enter customer name"
                />
              </div>
              <div className={styles.field}>
                <Text weight="semibold">Vehicle License Plate *</Text>
                <Input
                  size="large"
                  value={licensePlate}
                  onChange={(_, d) => setLicensePlate(d.value.toUpperCase())}
                  placeholder="e.g. OKB4821"
                />
              </div>
            </div>

            {duplicateCheck.isFlagged && (
              <MessageBar intent="warning">
                <MessageBarBody>
                  <MessageBarTitle>Duplicate License Plate Alert</MessageBarTitle>
                  {duplicateCheck.warningMessage}
                </MessageBarBody>
              </MessageBar>
            )}

            <div className={styles.gridTwo}>
              <div className={styles.field}>
                <Text weight="semibold">Approved Receiving Bin (Locked Tare Weight) *</Text>
                <Select
                  size="large"
                  value={selectedBinNumber}
                  onChange={(_, d) => setSelectedBinNumber(d.value)}
                >
                  {props.bins.map((b) => (
                    <option
                      key={b.binNumber}
                      value={b.binNumber}
                      disabled={b.conditionStatus !== "Active"}
                    >
                      {b.binNumber} — Verified Tare: {b.approvedTareWeightLb.toFixed(2)} lb (
                      {b.conditionStatus})
                    </option>
                  ))}
                </Select>
              </div>
              <div className={styles.field}>
                <Text weight="semibold">Locked Approved Tare Weight</Text>
                <Input
                  size="large"
                  readOnly
                  value={
                    selectedBin
                      ? `${selectedBin.approvedTareWeightLb.toFixed(2)} lb (Verified ${selectedBin.lastVerifiedDate})`
                      : "No bin selected"
                  }
                />
              </div>
            </div>

            <Text size={200}>
              Privacy Notice: Customer details are restricted to authorized Recycling Program staff
              per records-retention policy. Monitor customer transfer into the approved bin for
              contamination and unsafe objects.
            </Text>

            <div className={styles.footerActions}>
              <Button appearance="secondary" onClick={() => setStep(0)}>
                ← Back to Inspection
              </Button>
              <Button
                appearance="primary"
                disabled={!customerName.trim() || !normalizeLicensePlate(licensePlate) || !selectedBin}
                onClick={() => setStep(2)}
              >
                Continue to Weighing &amp; Scale Photo →
              </Button>
            </div>
          </Card>
        )}

        {/* STEP 2: Weighing & Mandatory Scale Photo */}
        {step === 2 && (
          <div className={styles.gridTwo}>
            <Card className={styles.card}>
              <Title3>Step 5 — Platform Scale Weighing</Title3>
              <Switch
                checked={scaleZeroConfirmed}
                onChange={(_, d) => setScaleZeroConfirmed(d.checked)}
                label="Confirmed: Platform scale reads 0.00 lb before placing loaded bin"
              />
              <div className={styles.field}>
                <Text weight="semibold">Gross Scale Weight (Including Bin {selectedBinNumber}) in lb *</Text>
                <Input
                  size="large"
                  type="number"
                  step="0.1"
                  value={grossWeightText}
                  onChange={(_, d) => setGrossWeightText(d.value)}
                  placeholder="e.g. 87.5"
                />
              </div>

              <Divider />
              <Text weight="semibold">Mandatory Scale-Weight Photograph *</Text>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoUpload}
              />
              {scalePhotoDataUrl ? (
                <img
                  src={scalePhotoDataUrl}
                  alt="Scale display reading"
                  className={styles.photoPreview}
                />
              ) : (
                <MessageBar intent="warning">
                  <MessageBarBody>
                    A clear photograph showing the scale weight reading is required before payment.
                  </MessageBarBody>
                </MessageBar>
              )}
            </Card>

            <Card className={styles.card}>
              <Title3>Step 6 — Locked Auto-Calculation</Title3>
              <div className={styles.calcBox}>
                <div className={styles.kpiMetric}>
                  <Text size={200}>Gross Weight</Text>
                  <Title3>{math.grossWeightLb.toFixed(2)} lb</Title3>
                </div>
                <div className={styles.kpiMetric}>
                  <Text size={200}>Approved Bin Tare (Locked)</Text>
                  <Title3>− {math.binTareWeightLb.toFixed(2)} lb</Title3>
                </div>
                <div className={styles.kpiMetric}>
                  <Text size={200}>Net Payable Weight</Text>
                  <Title2>{math.netPayableWeightLb.toFixed(2)} lb</Title2>
                </div>
                <div className={styles.kpiMetric}>
                  <Text size={200}>Posted Payout Rate (Locked)</Text>
                  <Title2>${math.payoutRatePerLb.toFixed(2)}/lb</Title2>
                </div>
                <div className={styles.payoutTotal}>
                  <div>
                    <Text size={300} style={{ color: "#d0e4f7", display: "block" }}>
                      Calculated Customer Payout
                    </Text>
                    <Text size={200} style={{ color: "#9ec5e6" }}>
                      Est. {math.estimatedCanCountLow.toLocaleString()}–
                      {math.estimatedCanCountHigh.toLocaleString()} cans
                    </Text>
                  </div>
                  <Title2 style={{ color: "#ffffff" }}>${math.customerPayment.toFixed(2)}</Title2>
                </div>
              </div>

              {validation.errors.length > 0 && (
                <MessageBar intent="error">
                  <MessageBarBody>
                    {validation.errors.map((err) => (
                      <div key={err}>• {err}</div>
                    ))}
                  </MessageBarBody>
                </MessageBar>
              )}

              {validation.warnings.length > 0 && (
                <MessageBar intent="warning">
                  <MessageBarBody>
                    {validation.warnings.map((w) => (
                      <div key={w}>• {w}</div>
                    ))}
                  </MessageBarBody>
                </MessageBar>
              )}

              <div className={styles.footerActions}>
                <Button appearance="secondary" onClick={() => setStep(1)}>
                  ← Back
                </Button>
                <Button appearance="subtle" onClick={handleRequestOverride}>
                  Supervisor Override / Void
                </Button>
                <Button
                  appearance="primary"
                  disabled={!validation.canIssuePayment}
                  onClick={() => setStep(3)}
                >
                  Review with Customer →
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* STEP 3: Customer Review & Cash Kiosk Payment */}
        {step === 3 && (
          <Card className={styles.card}>
            <Title3>Step 7 — Customer Review &amp; Cash Kiosk Dispensing</Title3>
            <Text>
              Review weight and payout breakdown with <strong>{customerName}</strong> (Plate:{" "}
              <strong>{normalizeLicensePlate(licensePlate)}</strong>), then enter the exact approved
              amount into the cash kiosk:
            </Text>
            <div className={styles.payoutTotal}>
              <div>
                <Text style={{ color: "#d0e4f7", display: "block" }}>
                  Enter Into Money Kiosk ({math.netPayableWeightLb.toFixed(2)} lb × $
                  {math.payoutRatePerLb.toFixed(2)}/lb)
                </Text>
              </div>
              <Title2 style={{ color: "#ffffff", fontSize: "34px" }}>
                ${math.customerPayment.toFixed(2)}
              </Title2>
            </div>
            <Checkbox
              checked={paymentDispensedConfirmed}
              onChange={(_, d) => setPaymentDispensedConfirmed(Boolean(d.checked))}
              label={`Confirmed: $${math.customerPayment.toFixed(2)} dispensed from cash kiosk, counted, and provided to customer`}
            />
            <Checkbox
              checked={movedToSecuredStorage}
              onChange={(_, d) => setMovedToSecuredStorage(Boolean(d.checked))}
              label="Confirmed: Purchased aluminum cans moved to secured processing/storage area"
            />
            <div className={styles.footerActions}>
              <Button appearance="secondary" onClick={() => setStep(2)}>
                ← Back to Scale
              </Button>
              <Button
                appearance="primary"
                disabled={!validation.canIssuePayment || !paymentDispensedConfirmed}
                onClick={handleCommitPayment}
              >
                Confirm Payment &amp; Complete Transaction
              </Button>
            </div>
          </Card>
        )}

        {/* STEP 4: Completed Receipt & Storage Confirmation */}
        {step === 4 && (
          <Card className={styles.card}>
            <Title3>Step 8 — Transaction Complete &amp; Receipt</Title3>
            <MessageBar intent="success">
              <MessageBarBody>
                <MessageBarTitle>
                  Transaction {props.confirmedTransactionNumber ?? submittedTxnNumber} Recorded
                </MessageBarTitle>
                Net Payable Weight: {math.netPayableWeightLb.toFixed(2)} lb | Payout: $
                {math.customerPayment.toFixed(2)} | Secured Storage:{" "}
                {movedToSecuredStorage ? "Confirmed" : "Pending Transfer"}
              </MessageBarBody>
            </MessageBar>
            <div className={styles.footerActions}>
              <Button appearance="primary" onClick={handleOpenReceipt}>
                Open &amp; Print Customer Receipt
              </Button>
              <Button appearance="secondary" onClick={resetForm}>
                Start Next Customer Transaction
              </Button>
            </div>
          </Card>
        )}
      </div>
    </FluentProvider>
  );
};
