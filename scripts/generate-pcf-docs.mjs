import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pcfRoot = path.join(root, "pcf-controls");
const controls = fs
  .readdirSync(pcfRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const lines = [
  "# RecPOS PCF Control Property & Binding Reference",
  "",
  "Auto-generated from each control's `ControlManifest.Input.xml` for Power Apps Canvas Studio makers.",
  "",
];

for (const ctrl of controls) {
  const xmlPath = path.join(pcfRoot, ctrl, ctrl, "ControlManifest.Input.xml");
  const xml = fs.readFileSync(xmlPath, "utf8");
  const dispMatch = /display-name-key="([^"]+)"/.exec(xml);
  const descMatch = /description-key="([^"]+)"/.exec(xml);
  const displayName = (dispMatch ? dispMatch[1] : ctrl).replace(/&amp;/g, "&");
  const description = (descMatch ? descMatch[1] : "").replace(/&amp;/g, "&");

  lines.push(`## \`RecPOS.${ctrl}\` — ${displayName}`);
  lines.push("");
  if (description) {
    lines.push(description);
    lines.push("");
  }
  lines.push("| Property | Type | Usage | Description |");
  lines.push("|---|---|---|---|");

  const propRegex =
    /<property\s+name="([^"]+)"[^>]*description-key="([^"]*)"[^>]*of-type="([^"]+)"[^>]*usage="([^"]+)"/g;
  let match;
  while ((match = propRegex.exec(xml)) !== null) {
    const [, name, desc, ofType, usage] = match;
    const cleanDesc = desc.replace(/&amp;/g, "&").replace(/\|/g, "\\|");
    lines.push(`| \`${name}\` | \`${ofType}\` | \`${usage}\` | ${cleanDesc} |`);
  }
  lines.push("");
}

const outPath = path.join(root, "docs", "pcf-property-reference.md");
fs.writeFileSync(outPath, lines.join("\n"));
console.log(`Generated ${outPath} for ${controls.length} PCF controls.`);
