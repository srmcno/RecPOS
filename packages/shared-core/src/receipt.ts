import { ReceiptData } from "./types";

function escapeHtml(value: string): string {
  return (value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatReceiptText(data: ReceiptData): string {
  const dt = new Date(data.transactionDateTime);
  const formattedDate = Number.isNaN(dt.getTime())
    ? data.transactionDateTime
    : dt.toLocaleString("en-US");

  return [
    "========================================",
    data.facilityName.toUpperCase(),
    "ALUMINUM CAN PURCHASING RECEIPT",
    "========================================",
    `Transaction #:   ${data.transactionNumber}`,
    `Date & Time:     ${formattedDate}`,
    `Customer:        ${data.customerName}`,
    `Receiving Bin:   ${data.binNumber}`,
    "----------------------------------------",
    `Gross Weight:    ${data.grossWeightLb.toFixed(2)} lb`,
    `Bin Tare Weight: -${data.binTareWeightLb.toFixed(2)} lb`,
    `Net Payable Wt:  ${data.netPayableWeightLb.toFixed(2)} lb`,
    `Price per Pound: $${data.payoutRatePerLb.toFixed(2)}/lb`,
    "----------------------------------------",
    `TOTAL PAYMENT:   $${data.totalPayment.toFixed(2)}`,
    data.hasSupervisorOverride ? "** Supervisor Adjustment Applied **" : "",
    "----------------------------------------",
    `Processed By:    ${data.employeeName}`,
    "Thank you for recycling with us!",
    "========================================",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatReceiptHtml(data: ReceiptData): string {
  const dt = new Date(data.transactionDateTime);
  const formattedDate = Number.isNaN(dt.getTime())
    ? data.transactionDateTime
    : dt.toLocaleString("en-US");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Receipt ${escapeHtml(data.transactionNumber)}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  body { font-family: 'Segoe UI', Arial, sans-serif; width: 72mm; margin: 0 auto; color: #111; font-size: 12px; }
  .header { text-align: center; border-bottom: 1px dashed #333; padding-bottom: 8px; margin-bottom: 8px; }
  .header h1 { font-size: 14px; margin: 0 0 2px; }
  .header p { margin: 0; font-size: 11px; color: #444; }
  .row { display: flex; justify-content: space-between; margin: 4px 0; }
  .divider { border-top: 1px dashed #333; margin: 8px 0; }
  .total { font-size: 16px; font-weight: 700; display: flex; justify-content: space-between; margin: 8px 0; }
  .badge { text-align: center; font-size: 10px; font-weight: 600; background: #fff4ce; padding: 3px; border: 1px solid #d1a000; margin: 6px 0; }
  .footer { text-align: center; margin-top: 10px; font-size: 11px; color: #555; }
</style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(data.facilityName)}</h1>
    <p>Aluminum Can Purchasing Receipt</p>
  </div>
  <div class="row"><span>Transaction #</span><strong>${escapeHtml(data.transactionNumber)}</strong></div>
  <div class="row"><span>Date &amp; Time</span><span>${escapeHtml(formattedDate)}</span></div>
  <div class="row"><span>Customer</span><span>${escapeHtml(data.customerName)}</span></div>
  <div class="row"><span>Receiving Bin</span><span>${escapeHtml(data.binNumber)}</span></div>
  <div class="divider"></div>
  <div class="row"><span>Gross Weight</span><span>${data.grossWeightLb.toFixed(2)} lb</span></div>
  <div class="row"><span>Bin Tare Weight</span><span>-${data.binTareWeightLb.toFixed(2)} lb</span></div>
  <div class="row"><span><strong>Net Payable Weight</strong></span><strong>${data.netPayableWeightLb.toFixed(2)} lb</strong></div>
  <div class="row"><span>Price per Pound</span><span>$${data.payoutRatePerLb.toFixed(2)}/lb</span></div>
  <div class="divider"></div>
  <div class="total"><span>TOTAL PAYMENT</span><span>$${data.totalPayment.toFixed(2)}</span></div>
  ${data.hasSupervisorOverride ? '<div class="badge">Supervisor Authorized Adjustment</div>' : ""}
  <div class="divider"></div>
  <div class="row"><span>Attendant</span><span>${escapeHtml(data.employeeName)}</span></div>
  <div class="footer">Thank you for supporting community recycling!</div>
</body>
</html>`;
}
