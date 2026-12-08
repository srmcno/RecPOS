import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pcfDir = path.join(root, "pcf-controls");
const controls = fs
  .readdirSync(pcfDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

console.log(`Building ${controls.length} RecPOS PCF controls...`);

for (const ctrl of controls) {
  const ctrlDir = path.join(pcfDir, ctrl);
  const pkg = JSON.parse(fs.readFileSync(path.join(ctrlDir, "package.json"), "utf8"));
  console.log(`\n==> [${ctrl}] (${pkg.name})`);
  execSync(`npm --workspace=${pkg.name} run build`, {
    cwd: root,
    stdio: "inherit",
  });
}

console.log(`\nAll ${controls.length} PCF controls built successfully.`);
