import { useEffect, useState } from "react";

/**
 * Reads what the panels display: the owner, the pending owner, whether the acting issuer
 * is authorized, and the event log. Reloads whenever `version` changes.
 */
export function useRegistryState(contract, issuerAddress, fromBlock, version) {
  const [roles, setRoles] = useState({ owner: null, pendingOwner: null, issuerAuthorized: null });
  const [log, setLog] = useState({ events: [], error: null });

  useEffect(() => {
    if (!contract) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const [owner, pendingOwner, issuerAuthorized] = await Promise.all([
          contract.owner(),
          contract.pendingOwner(),
          issuerAddress ? contract.isAuthorizedIssuer(issuerAddress) : null,
        ]);
        if (!cancelled) setRoles({ owner, pendingOwner, issuerAuthorized });
      } catch {
        if (!cancelled) setRoles((r) => ({ ...r, issuerAuthorized: null }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [contract, issuerAddress, version]);

  useEffect(() => {
    if (!contract) return undefined;
    let cancelled = false;
    (async () => {
      try {
        // Only from the deployment block onward, to avoid scanning the whole chain.
        const events = await contract.queryFilter("*", fromBlock || 0, "latest");
        if (!cancelled) setLog({ events: [...events].reverse(), error: null });
      } catch (error) {
        if (!cancelled) setLog({ events: [], error });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [contract, fromBlock, version]);

  return { ...roles, ...log };
}
