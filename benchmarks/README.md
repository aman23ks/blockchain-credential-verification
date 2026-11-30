# Gas benchmarks

```bash
npm run bench
```

`run.js` builds a temporary Hardhat project in `benchmarks/.work/` containing the
production contracts and the variants below, then measures them with Solidity
0.8.24, optimizer off and optimizer on (200 runs). The production contracts,
tests and coverage report are not affected.

| Variant | Purpose |
| --- | --- |
| `contracts/strs/` | The production registry with each custom error replaced by a `require` string |
| `contracts/packed/PackedRegistry.sol` | `issuedAt` as `uint64`, so a credential record fits in one storage slot |
| `contracts/packed/MerkleAnchor.sol` | Stores one Merkle root per batch |

`measure.js` also reports registration gas over 1,000 credentials and two
security behaviours: a deauthorized issuer can still revoke its own credentials,
and a second registration of the same digest reverts.

## Reading the results

- The `require` variant's saving depends on the length of its error strings. Its
  source comments are copied from the production contracts, including references
  to custom errors.
- `MerkleAnchor` measures only the cost of anchoring a root. It does not verify
  Merkle proofs or revoke individual credentials.
- The per-credential batch figure is the anchoring gas divided by an assumed
  batch of 500. The tree itself is built off-chain and is not part of this
  benchmark.
- Registration gas varies slightly between hashes because zero and non-zero
  calldata bytes are priced differently.
- Timing measurements (verification latency, file hashing) are not covered.
