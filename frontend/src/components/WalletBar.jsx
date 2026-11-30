import { LOCAL_RPC } from "../lib/registry.js";

/** Chooses who signs transactions: Hardhat's local test accounts or MetaMask. */
export default function WalletBar({ mode, onMode, localAllowed, wallet }) {
  const metamask = mode === "metamask";
  const summary = metamask
    ? wallet.error || (wallet.address ? `Connected: ${wallet.address}` : "Not connected")
    : `Using Hardhat dev accounts on ${LOCAL_RPC}`;

  return (
    <section className="walletbar">
      <strong>Sign transactions with:</strong>
      <label>
        <input type="radio" name="mode" id="modeLocal" checked={!metamask} disabled={!localAllowed} onChange={() => onMode("local")} /> Local test accounts
      </label>
      <label>
        <input type="radio" name="mode" id="modeMM" checked={metamask} onChange={() => onMode("metamask")} /> MetaMask
      </label>
      {metamask && !wallet.signer && (
        <button id="btnConnect" className="secondary" onClick={wallet.connect}>
          Connect MetaMask
        </button>
      )}
      <span className="status" id="walletStatus" style={{ display: "inline", margin: 0, padding: 0 }}>
        {summary}
      </span>
    </section>
  );
}
