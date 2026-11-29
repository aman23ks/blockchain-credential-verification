import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { LOCAL_CHAIN_ID, LOCAL_RPC, sleep } from "../lib/registry.js";

/**
 * Loads deployment.json (written by scripts/deploy.js) and, for the local chain, connects
 * to the Hardhat node. Keeps retrying, so the page can be opened before the node is
 * running or the contract is deployed.
 */
export function useDeployment() {
  const [result, setResult] = useState({ deployment: null, localProvider: null, localAccounts: [], problem: "" });

  useEffect(() => {
    let cancelled = false;
    let provider = null;
    const report = (problem, extra = {}) => !cancelled && setResult((r) => ({ ...r, ...extra, problem }));

    async function fetchDeployment() {
      while (!cancelled) {
        try {
          const response = await fetch("/deployment.json", { cache: "no-store" });
          if (response.ok) return await response.json();
          report("No deployment yet — run `npm run deploy:local` (waiting…)");
        } catch {
          report("Could not read deployment.json (retrying…)");
        }
        await sleep(2000);
      }
      return null;
    }

    (async () => {
      let deployment = await fetchDeployment();
      if (cancelled) return;
      if (deployment.chainId !== LOCAL_CHAIN_ID) {
        report("", { deployment });
        return;
      }
      // cacheTimeout -1: the local chain mines instantly, so cached nonces or results go stale at once.
      provider = new ethers.JsonRpcProvider(LOCAL_RPC, undefined, { cacheTimeout: -1 });
      while (!cancelled) {
        try {
          const accounts = (await provider.send("eth_accounts", [])).map((a) => ethers.getAddress(a));
          if ((await provider.getCode(deployment.address)) !== "0x") {
            report("", { deployment, localProvider: provider, localAccounts: accounts });
            return;
          }
          report("No contract on this chain yet — run `npm run deploy:local` (waiting…)");
          deployment = await fetchDeployment();
        } catch {
          report("Blockchain not reachable — run `npm run node` (retrying…)");
        }
        await sleep(2000);
      }
    })();

    return () => {
      cancelled = true;
      provider?.destroy();
    };
  }, []);

  return result;
}
