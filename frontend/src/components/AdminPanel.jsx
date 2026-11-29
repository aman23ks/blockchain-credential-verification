import { useState } from "react";
import { ethers } from "ethers";
import { readAddress, short } from "../lib/registry.js";
import Status from "./Status.jsx";

/** Registry administrator: manages issuers and hands over the owner role. */
export default function AdminPanel({ mode, wallet, owner, pendingOwner, defaultIssuer, runTx }) {
  const [issuer, setIssuer] = useState(defaultIssuer);
  const [newOwner, setNewOwner] = useState("");
  const [result, setResult] = useState(null);

  const send = (label, role, call) => runTx(setResult, label, role, call);

  let auth = null;
  if (owner && mode === "local") {
    auth = { ok: true, text: `Local mode signs admin actions as the owner (${short(owner)}).` };
  } else if (owner) {
    const isOwner = wallet.address?.toLowerCase() === owner.toLowerCase();
    if (!wallet.address) auth = { ok: false, text: "Connect MetaMask to act as admin." };
    else auth = isOwner ? { ok: true, text: "✔ Your wallet is the registry owner" } : { ok: false, text: "✖ Your wallet is not the owner (admin actions will revert)" };
  }
  const hasPending = pendingOwner && pendingOwner !== ethers.ZeroAddress;

  return (
    <section className="card">
      <h2>
        Registry Admin <span className="tag">owner</span>
      </h2>
      <div className="who" id="ownerInfo">
        {owner && `Owner: ${owner}`}
        {hasPending && `  ·  pending: ${pendingOwner}`}
      </div>
      {auth && <div className={`authline ${auth.ok ? "yes" : "no"}`}>{auth.text}</div>}

      <label htmlFor="issuerInput">Institution wallet</label>
      <input type="text" id="issuerInput" placeholder="0x…" value={issuer} onChange={(e) => setIssuer(e.target.value)} />
      <div className="row">
        <button id="btnAuth" onClick={() => send("authorizeIssuer", "admin", (c) => c.authorizeIssuer(readAddress(issuer)))}>
          Authorize issuer
        </button>
        <button id="btnDeauth" className="secondary" onClick={() => send("deauthorizeIssuer", "admin", (c) => c.deauthorizeIssuer(readAddress(issuer)))}>
          Deauthorize
        </button>
      </div>

      <hr className="divider" />
      <label htmlFor="ownerInput">Transfer admin role (two-step)</label>
      <input type="text" id="ownerInput" placeholder="New owner address" value={newOwner} onChange={(e) => setNewOwner(e.target.value)} />
      <div className="row">
        <button id="btnTransfer" className="secondary" onClick={() => send("transferOwnership", "admin", (c) => c.transferOwnership(readAddress(newOwner)))}>
          Start transfer
        </button>
        <button id="btnAccept" className="secondary" onClick={() => send("acceptOwnership", "pending", (c) => c.acceptOwnership())}>
          Accept as pending owner
        </button>
      </div>
      <Status id="adminStatus" value={result} />
    </section>
  );
}
