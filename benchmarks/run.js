/**
 * Reproduces the gas benchmarks: npm run bench
 *
 * Builds a throwaway Hardhat project in benchmarks/.work/ that holds the
 * production contracts next to the benchmark variants, then measures all of them
 * with the optimizer off and on. The production project is not modified.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const here = __dirname;
const work = path.join(here, ".work");
const hardhat = require.resolve("hardhat/internal/cli/bootstrap");

for (const optimizer of ["0", "1"]) {
  fs.rmSync(work, { recursive: true, force: true });
  fs.cpSync(path.join(here, "..", "contracts"), path.join(work, "contracts"), { recursive: true });
  fs.cpSync(path.join(here, "contracts"), path.join(work, "contracts"), { recursive: true });
  for (const file of ["hardhat.config.js", "measure.js"]) {
    fs.copyFileSync(path.join(here, file), path.join(work, file));
  }
  console.log(`\n=== Optimizer ${optimizer === "1" ? "on (200 runs)" : "off"} ===`);
  execFileSync(process.execPath, [hardhat, "run", "measure.js"], {
    cwd: work,
    stdio: "inherit",
    env: { ...process.env, OPT: optimizer },
  });
}
fs.rmSync(work, { recursive: true, force: true });
