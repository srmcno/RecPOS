import * as React from "react";
import {
  Badge,
  Card,
  FluentProvider,
  Text,
  Title1,
  Title2,
  Title3,
  makeStyles,
  tokens,
  webDarkTheme,
} from "@fluentui/react-components";
import { PROHIBITED_MATERIALS, PayoutRateRecord } from "@recpos/shared-core";

export interface RateSignageBoardProps {
  facilityName: string;
  operatingHours: string;
  activeRate: PayoutRateRecord;
}

const useStyles = makeStyles({
  root: {
    minHeight: "100%",
    padding: "28px",
    backgroundColor: "#0d1b2a",
    color: "#f8fafc",
    display: "flex",
    flexDirection: "column",
    gap: "24px",
    boxSizing: "border-box",
  },
  hero: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
    padding: "28px 32px",
    borderRadius: tokens.borderRadiusXLarge,
    backgroundColor: "#1b3a57",
    border: "2px solid #38bdf8",
  },
  heroSuspended: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
    padding: "28px 32px",
    borderRadius: tokens.borderRadiusXLarge,
    backgroundColor: "#5c1118",
    border: "3px solid #f87171",
  },
  priceBlock: {
    textAlign: "right",
  },
  bigPrice: {
    fontSize: "64px",
    lineHeight: "1",
    fontWeight: 800,
    color: "#4ade80",
    display: "block",
  },
  columns: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: "20px",
  },
  panel: {
    padding: "22px",
    backgroundColor: "#13293d",
    border: "1px solid #2b4c6f",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  listGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "8px",
  },
  prohibitedTag: {
    padding: "8px 10px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: "rgba(239, 68, 68, 0.16)",
    border: "1px solid rgba(248, 113, 113, 0.45)",
    color: "#fecaca",
    fontWeight: 600,
  },
  acceptedTag: {
    padding: "10px 12px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: "rgba(34, 197, 94, 0.16)",
    border: "1px solid rgba(74, 222, 128, 0.45)",
    color: "#bbf7d0",
    fontWeight: 600,
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "12px",
    color: "#94a3b8",
    fontSize: "13px",
  },
});

export const RateSignageBoardApp: React.FC<RateSignageBoardProps> = (props) => {
  const styles = useStyles();
  const isSuspended = props.activeRate.status !== "Active";
  const effectiveDate = new Date(props.activeRate.effectiveDateTime);
  const formattedEffective = Number.isNaN(effectiveDate.getTime())
    ? props.activeRate.effectiveDateTime
    : effectiveDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

  return (
    <FluentProvider theme={webDarkTheme}>
      <div className={styles.root}>
        <div className={isSuspended ? styles.heroSuspended : styles.hero}>
          <div>
            <Badge appearance="filled" color={isSuspended ? "danger" : "success"} size="large">
              {isSuspended ? "PURCHASING TEMPORARILY SUSPENDED" : "NOW PURCHASING ALUMINUM CANS"}
            </Badge>
            <Title1 style={{ display: "block", marginTop: "10px", color: "#ffffff" }}>
              {props.facilityName}
            </Title1>
            <Text size={400} style={{ color: "#cbd5e1" }}>
              Community Aluminum Beverage Can Purchasing Program
            </Text>
          </div>

          <div className={styles.priceBlock}>
            {isSuspended ? (
              <>
                <Title2 style={{ color: "#fecaca", display: "block" }}>RATE ON HOLD</Title2>
                <Text size={300} style={{ color: "#fde68a" }}>
                  {props.activeRate.suspensionReason ??
                    "Purchasing paused due to downstream aluminum market conditions."}
                </Text>
              </>
            ) : (
              <>
                <span className={styles.bigPrice}>
                  ${props.activeRate.payoutRatePerLb.toFixed(2)}
                </span>
                <Title3 style={{ color: "#e2e8f0", display: "block" }}>
                  PER NET POUND (CASH)
                </Title3>
                <Text size={300} style={{ color: "#93c5fd" }}>
                  Effective Date: {formattedEffective}
                </Text>
              </>
            )}
          </div>
        </div>

        <div className={styles.columns}>
          <Card className={styles.panel}>
            <Title3 style={{ color: "#86efac" }}>ACCEPTED FOR CASH PAYOUT</Title3>
            <div className={styles.acceptedTag}>
              Clean, drained aluminum beverage cans (~32–34 standard 12-oz cans per pound)
            </div>
            <div className={styles.acceptedTag}>
              Weighed in facility-provided tared receiving bins on certified platform scale
            </div>
            <div className={styles.acceptedTag}>
              Instant cash payment via station money kiosk with itemized printed receipt
            </div>
          </Card>

          <Card className={styles.panel}>
            <Title3 style={{ color: "#fca5a5" }}>NOT ACCEPTED (NO CASH PAYOUT)</Title3>
            <div className={styles.listGrid}>
              {PROHIBITED_MATERIALS.map((m) => (
                <div key={m.code} className={styles.prohibitedTag}>
                  ✕ {m.label}
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className={styles.footer}>
          <span>Operating Hours: {props.operatingHours}</span>
          <span>
            Management reserves the right to adjust or suspend the posted payout rate based on
            aluminum market conditions.
          </span>
        </div>
      </div>
    </FluentProvider>
  );
};
