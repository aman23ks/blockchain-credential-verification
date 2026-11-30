// Constants and helpers shared by the web client. Nothing here depends on React.
import { ethers } from "ethers";

export const LOCAL_RPC = "http://127.0.0.1:8545";
export const LOCAL_CHAIN_ID = 31337;
/** Hardhat's unlocked dev accounts stand in for stakeholder wallets in local mode. */
export const LOCAL_ROLES = { university: 1, verifier: 2, attacker: 3 };
export const EXPLORERS = { 11155111: "https://sepolia.etherscan.io" };

/** Plain-language explanations for the contract's custom errors. */
const FRIENDLY = {
  NotOwner: "Only the registry owner (admin) can do this.",
  NotPendingOwner: "Only the pending owner can accept the admin role.",
  NotAuthorizedIssuer: "This wallet is not an authorized issuer. The admin must authorize it first.",
  ZeroAddress: "The zero address is not allowed here.",
  IssuerAlreadyAuthorized: "This institution is already authorized.",
  IssuerNotAuthorized: "This address is not currently an authorized issuer.",
  EmptyCredentialHash: "The credential hash cannot be empty.",
  CredentialAlreadyRegistered: "A credential with this hash is already registered.",
  CredentialNotFound: "No credential with this hash exists.",
  NotOriginalIssuer: "Only the institution that issued this credential can revoke it.",
  CredentialAlreadyRevoked: "This credential has already been revoked.",
};

export const short = (address) => (address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "");
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const isHash = (value) => /^0x[0-9a-fA-F]{64}$/.test(value);

/** SHA-256 of a file, computed in the browser. The file itself is never uploaded. */
export async function sha256Hex(file) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return "0x" + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Validates typed addresses, so other text is not treated as an ENS name. */
export function readAddress(text) {
  const value = text.trim();
  if (!ethers.isAddress(value)) throw new Error("Enter a valid wallet address: 0x followed by 40 hex characters.");
  return value;
}

/**
 * Turns an ethers or wallet error into something readable, decoding the contract's
 * custom errors with the ABI.
 * @returns {{ code?: string, message: string }}
 */
export function explain(error, abi) {
  if (error?.code === "ACTION_REJECTED") return { message: "You rejected the transaction in your wallet." };
  let revert = error?.revert;
  const data = error?.data ?? error?.info?.error?.data?.data ?? error?.info?.error?.data;
  if (!revert && typeof data === "string" && abi) {
    try {
      revert = new ethers.Interface(abi).parseError(data);
    } catch {
      // Not one of this contract's errors; fall through to the generic message.
    }
  }
  if (revert?.name) {
    const args = [...(revert.args || [])]
      .map((a) => (typeof a === "string" && a.length > 20 ? short(a) : String(a)))
      .join(", ");
    return { code: `${revert.name}(${args})`, message: FRIENDLY[revert.name] || "" };
  }
  return { message: error?.shortMessage || error?.message || String(error) };
}
