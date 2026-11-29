import { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { explain, LOCAL_CHAIN_ID, LOCAL_ROLES, short } from "./lib/registry.js";
import { useDeployment } from "./hooks/useDeployment.js";
import { useMetaMask } from "./hooks/useMetaMask.js";
import { useRegistryState } from "./hooks/useRegistryState.js";
import WalletBar from "./components/WalletBar.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import IssuerPanel from "./components/IssuerPanel.jsx";
import VerifierPanel from "./components/VerifierPanel.jsx";
import EventLog from "./components/EventLog.jsx";
import { status, TxHash } from "./components/Status.jsx";

function Header({ children }) {
  return (
    <header>
      <h1>Academic Credential Registry — Group 27</h1>
      <span className="meta" id="netInfo">
        {children}
      </span>
    </header>
  );
}

/** Waits for a deployment before showing the panels. */
export default function App() {
  const connection = useDeployment();
  const { deployment, problem } = connection;

  if (!deployment) {
    return (
      <Header>
        <span className={problem ? "err" : undefined}>{problem || "connecting…"}</span>
      </Header>
    );
  }
  return (
    <>
      <Header>
        {deployment.network} · chainId {deployment.chainId} · contract {deployment.address}
      </Header>
      <Registry {...connection} />
    </>
  );
}

/** The panels, plus the state they share: signing mode, acting issuer and contract reads. */
function Registry({ deployment, localProvider, localAccounts }) {
  // On a public network there are no unlocked accounts, so MetaMask is required.
  const isLocal = deployment.chainId === LOCAL_CHAIN_ID;
  const [mode, setMode] = useState(isLocal ? "local" : "metamask");
  const [issuerIndex, setIssuerIndex] = useState(LOCAL_ROLES.university);
  const [version, setVersion] = useState(0); // bumped after each transaction to reload
  const wallet = useMetaMask(deployment.chainId);

  const readProvider = mode === "metamask" ? wallet.provider : localProvider;
  const contract = useMemo(
    () => (readProvider ? new ethers.Contract(deployment.address, deployment.abi, readProvider) : null),
    [readProvider, deployment]
  );
  const issuerAddress = mode === "metamask" ? wallet.address : localAccounts[issuerIndex];
  const registry = useRegistryState(contract, issuerAddress, deployment.blockNumber, version);

  useEffect(() => setVersion((v) => v + 1), [mode]);

  /** Display name for known addresses, for example " (University)". */
  function label(address) {
    const names = {};
    if (isLocal) {
      names[localAccounts[LOCAL_ROLES.university]] = "University";
      names[localAccounts[LOCAL_ROLES.verifier]] = "Verifier";
      names[localAccounts[LOCAL_ROLES.attacker]] = "Unauthorized wallet";
    }
    if (wallet.address && !names[wallet.address]) names[wallet.address] = "You";
    const parts = [address === registry.owner && "Admin", names[address]].filter(Boolean);
    return parts.length ? ` (${parts.join(", ")})` : "";
  }

  /** The connected wallet in MetaMask mode, or the local test account that plays the role. */
  async function signerFor(role) {
    if (mode === "metamask") {
      if (!wallet.signer) throw new Error("Connect MetaMask first.");
      return wallet.signer;
    }
    let address = localAccounts[issuerIndex];
    if (role === "admin") address = await contract.owner();
    if (role === "pending") address = await contract.pendingOwner();
    if (!address || address === ethers.ZeroAddress) throw new Error("There is no pending owner to accept.");
    if (!localAccounts.includes(address)) throw new Error(`${short(address)} is not a local test account; switch to MetaMask mode.`);
    return localProvider.getSigner(address);
  }

  /** Sends a transaction as `role` and reports progress and the outcome in a panel. */
  async function runTx(setResult, name, role, send) {
    const confirm = mode === "metamask" ? " Confirm in MetaMask." : "";
    setResult(status({ kind: "warn", text: `Sending ${name}…${confirm}` }));
    try {
      const signer = await signerFor(role);
      const tx = await send(new ethers.Contract(deployment.address, deployment.abi, signer));
      setResult(status({ kind: "warn", text: `Waiting for ${name} to be mined…` }));
      const receipt = await tx.wait();
      setResult(
        status({
          kind: "ok",
          title: `✔ ${name} confirmed`,
          rows: [
            ["tx", <TxHash hash={receipt.hash} chainId={deployment.chainId} />],
            ["block", receipt.blockNumber],
            ["gas used", String(receipt.gasUsed)],
          ],
        })
      );
    } catch (error) {
      const { code, message } = explain(error, deployment.abi);
      setResult(status({ kind: "bad", title: "⛔ Not completed", code, text: message }));
    }
    setVersion((v) => v + 1);
  }

  return (
    <main>
      <WalletBar mode={mode} onMode={setMode} localAllowed={isLocal} wallet={wallet} />
      <div className="grid">
        <AdminPanel
          mode={mode}
          wallet={wallet}
          owner={registry.owner}
          pendingOwner={registry.pendingOwner}
          defaultIssuer={isLocal ? localAccounts[LOCAL_ROLES.university] : ""}
          runTx={runTx}
        />
        <IssuerPanel
          mode={mode}
          wallet={wallet}
          localAccounts={localAccounts}
          issuerIndex={issuerIndex}
          onIssuerIndex={setIssuerIndex}
          authorized={issuerAddress ? registry.issuerAuthorized : null}
          runTx={runTx}
        />
        <VerifierPanel contract={contract} abi={deployment.abi} label={label} localMode={mode === "local"} />
      </div>
      <EventLog events={registry.events} error={registry.error} label={label} />
    </main>
  );
}
