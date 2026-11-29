import { useCallback, useEffect, useRef, useState } from "react";
import { ethers } from "ethers";
import { explain, LOCAL_CHAIN_ID, LOCAL_RPC } from "../lib/registry.js";

const DISCONNECTED = { provider: null, signer: null, address: null, error: "" };

/** Switches the wallet to the deployment's chain, adding the local Hardhat network if it is missing. */
async function ensureChain(provider, chainId) {
  if (Number((await provider.getNetwork()).chainId) === chainId) return;
  const hex = "0x" + chainId.toString(16);
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  } catch (error) {
    if (error.code !== 4902 || chainId !== LOCAL_CHAIN_ID) throw error;
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [{ chainId: hex, chainName: "Hardhat Local", rpcUrls: [LOCAL_RPC], nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 } }],
    });
  }
}

/** Connection to the browser wallet through the EIP-1193 provider (window.ethereum). */
export function useMetaMask(chainId) {
  const [wallet, setWallet] = useState(DISCONNECTED);
  const connected = useRef(false);
  connected.current = Boolean(wallet.signer);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setWallet({ ...DISCONNECTED, error: "MetaMask was not detected in this browser." });
      return;
    }
    try {
      const first = new ethers.BrowserProvider(window.ethereum);
      await first.send("eth_requestAccounts", []);
      await ensureChain(first, chainId);
      // A new provider, because the old one may still be bound to the previous chain.
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      setWallet({ provider, signer, address: await signer.getAddress(), error: "" });
    } catch (error) {
      setWallet({ ...DISCONNECTED, error: explain(error).message });
    }
  }, [chainId]);

  // Follow account changes, and reload on chain changes as MetaMask recommends.
  useEffect(() => {
    const ethereum = window.ethereum;
    if (!ethereum?.on) return undefined;
    const onAccounts = () => {
      const reconnect = connected.current;
      setWallet(DISCONNECTED);
      if (reconnect) connect();
    };
    const onChain = () => window.location.reload();
    ethereum.on("accountsChanged", onAccounts);
    ethereum.on("chainChanged", onChain);
    return () => {
      ethereum.removeListener?.("accountsChanged", onAccounts);
      ethereum.removeListener?.("chainChanged", onChain);
    };
  }, [connect]);

  return { ...wallet, connect };
}
