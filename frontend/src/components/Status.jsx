import { EXPLORERS } from "../lib/registry.js";

let sequence = 0;
/** Tags a status with a new sequence number, so each update can be told apart. */
export const status = (value) => ({ ...value, seq: ++sequence });

/**
 * Result box under a panel.
 * value: { kind: "ok" | "bad" | "warn", title?, text?, code?, rows?: [label, content][] }
 */
export default function Status({ id, value }) {
  if (!value) return <div id={id} className="status" />;
  const { kind, title, text, code, rows, seq } = value;
  return (
    <div id={id} className={`status show ${kind}`} data-seq={seq} role="status">
      {title && <div className="big">{title}</div>}
      {code && (
        <>
          <code>{code}</code>
          <br />
        </>
      )}
      {text}
      {rows && (
        <dl>
          {rows.map(([label, content]) => (
            <div key={label} style={{ display: "contents" }}>
              <dt>{label}</dt>
              <dd>{content}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** Transaction hash, linked to a block explorer on public networks. */
export function TxHash({ hash, chainId }) {
  const base = EXPLORERS[chainId];
  if (!base) return hash;
  return (
    <a href={`${base}/tx/${hash}`} target="_blank" rel="noopener noreferrer">
      {hash}
    </a>
  );
}
