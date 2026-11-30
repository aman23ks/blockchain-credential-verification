import { useState } from "react";
import { LOCAL_ROLES, sha256Hex } from "../lib/registry.js";
import FileDrop from "./FileDrop.jsx";
import Status from "./Status.jsx";

/** Issuing institution: hashes a credential file, then registers or revokes the hash. */
export default function IssuerPanel({ mode, wallet, localAccounts, issuerIndex, onIssuerIndex, authorized, runTx }) {
  const [file, setFile] = useState(null); // { name, hash }
  const [result, setResult] = useState(null);

  const choose = async (chosen) => setFile({ name: chosen.name, hash: await sha256Hex(chosen) });
  const send = (label, call) => runTx(setResult, label, "issuer", call);

  return (
    <section className="card">
      <h2>
        Issuing Institution <span className="tag">issuer</span>
      </h2>
      {mode === "local" ? (
        <div>
          <label htmlFor="issuerAs">Acting as</label>
          <select id="issuerAs" value={issuerIndex} onChange={(e) => onIssuerIndex(Number(e.target.value))}>
            <option value={LOCAL_ROLES.university}>University — {localAccounts[LOCAL_ROLES.university]}</option>
            <option value={LOCAL_ROLES.attacker}>Unauthorized wallet — {localAccounts[LOCAL_ROLES.attacker]}</option>
          </select>
        </div>
      ) : (
        <div className="who">{wallet.address ? `Signing as ${wallet.address} (MetaMask)` : "Connect MetaMask to sign as your institution wallet."}</div>
      )}
      {authorized !== null && (
        <div id="issuerAuth" className={`authline ${authorized ? "yes" : "no"}`}>
          {authorized ? "✔ This wallet is an authorized issuer" : "✖ This wallet is NOT authorized — the admin must authorize it first"}
        </div>
      )}

      <label>Credential file</label>
      <FileDrop id="issueDrop" inputId="issueFile" placeholder="Drop a diploma file here or click to choose" fileName={file?.name} onFile={choose} />
      <div className="hash" id="issueHash">
        {file ? file.hash : "SHA-256 is computed locally in the browser"}
      </div>
      <div className="row">
        <button id="btnRegister" disabled={!file} onClick={() => send("registerCredential", (c) => c.registerCredential(file.hash))}>
          Register hash on-chain
        </button>
        <button id="btnRevoke" className="secondary" disabled={!file} onClick={() => send("revokeCredential", (c) => c.revokeCredential(file.hash))}>
          Revoke
        </button>
      </div>
      <Status id="issueStatus" value={result} />
    </section>
  );
}
