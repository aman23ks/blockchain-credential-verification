import { explain, short } from "../lib/registry.js";

/** Audit trail: every event the contract has emitted, newest first. */
export default function EventLog({ events, error, label }) {
  const format = (value) => {
    if (typeof value === "string" && value.length === 42) return `${short(value)}${label(value)}`;
    if (typeof value === "string" && value.length === 66) return short(value);
    return String(value);
  };

  return (
    <section className="card" id="log">
      <h2>On-chain event log</h2>
      <div className="who">Events emitted by CredentialRegistry (newest first)</div>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Block</th>
              <th>Event</th>
              <th>Details</th>
              <th>Tx</th>
            </tr>
          </thead>
          <tbody id="logBody">
            {error && (
              <tr>
                <td colSpan={4}>Could not load events: {explain(error).message}</td>
              </tr>
            )}
            {!error && events.length === 0 && (
              <tr>
                <td colSpan={4}>No events yet</td>
              </tr>
            )}
            {events.map((event) => (
              <tr key={`${event.transactionHash}-${event.index}`}>
                <td>{event.blockNumber}</td>
                <td>
                  <b>{event.eventName}</b>
                </td>
                <td className="mono">
                  {event.fragment.inputs.map((input, i) => (
                    <div key={input.name}>
                      {input.name}={format(event.args[i])}
                    </div>
                  ))}
                </td>
                <td className="mono">{short(event.transactionHash)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
