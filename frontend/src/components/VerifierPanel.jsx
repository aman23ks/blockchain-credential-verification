import { useState } from "react";
import { explain, isHash, sha256Hex } from "../lib/registry.js";
import FileDrop from "./FileDrop.jsx";
import Status, { status } from "./Status.jsx";

/** Verifier: checks a file or a pasted hash against the registry. Read-only, so no gas. */
export default function VerifierPanel({ contract, abi, label, localMode }) {
  const [fileName, setFileName] = useState("");
  const [hash, setHash] = useState("");
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState(null);

  async function verify(value) {
    setHash(value);
    try {
      if (!contract) throw new Error("Connect MetaMask first.");
      const [record, valid] = await Promise.all([contract.getCredential(value), contract.isCredentialValid(value)]);
      if (!record.exists) {
        setResult(status({ kind: "bad", title: "✖ Not found", text: "No credential with this hash is registered. The file may be forged or altered." }));
        return;
      }
      const issuerAuthorized = await contract.isAuthorizedIssuer(record.issuer);
      const rows = [
        ["issuer", `${record.issuer}${label(record.issuer)}`],
        ["issuer authorized", String(issuerAuthorized)],
        ["issued at", new Date(Number(record.issuedAt) * 1000).toLocaleString()],
        ["revoked", String(record.revoked)],
      ];
      setResult(
        status(
          valid
            ? { kind: "ok", title: "✔ Valid credential", rows }
            : { kind: "bad", title: "✖ Invalid", text: record.revoked ? "Revoked by the issuer." : "The issuer is no longer authorized.", rows }
        )
      );
    } catch (error) {
      const { code, message } = explain(error, abi);
      setResult(status({ kind: "bad", code, text: message }));
    }
  }

  async function chooseFile(file) {
    setFileName(file.name);
    verify(await sha256Hex(file));
  }

  function checkTyped() {
    const value = typed.trim();
    if (!isHash(value)) {
      setResult(status({ kind: "bad", text: "Enter a 0x-prefixed SHA-256 hash (64 hex characters)." }));
      return;
    }
    setFileName("");
    verify(value);
  }

  return (
    <section className="card">
      <h2>
        Verifier / Employer <span className="tag">read-only</span>
      </h2>
      <div className="who">{localMode ? "No wallet or gas needed — verification is a free read." : "Verification is a free read, made through your connected wallet."}</div>
      <label>Credential file presented by the student</label>
      <FileDrop id="verifyDrop" inputId="verifyFile" placeholder="Drop the file to verify" fileName={fileName} onFile={chooseFile} />
      <p className="or">or check a hash directly</p>
      <div className="row" style={{ marginTop: 4 }}>
        <input type="text" id="hashInput" placeholder="0x… (64 hex characters)" style={{ flex: 1, minWidth: 0 }} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button id="btnCheckHash" className="secondary" onClick={checkTyped}>
          Check
        </button>
      </div>
      <div className="hash" id="verifyHash">
        {hash || "—"}
      </div>
      <Status id="verifyStatus" value={result} />
    </section>
  );
}
