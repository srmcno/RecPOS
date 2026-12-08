import { execSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const solutions = [
  path.join(root, "solutions", "RecPOS.Core", "RecPOS.Core.cdsproj"),
  path.join(root, "solutions", "RecPOS.Apps", "RecPOS.Apps.cdsproj"),
];

for (const sln of solutions) {
  console.log(`\n==> Building Power Platform Solution (Production): ${path.basename(sln)}`);
  execSync(
    `dotnet build "${sln}" -c Release -p:PcfAlwaysNpmRunBuild=true -p:PcfBuildMode=production`,
    {
      cwd: root,
      stdio: "inherit",
    }
  );
}

console.log("\nAll Power Platform Solution packages built successfully.");
