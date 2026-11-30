const { ethers } = require("hardhat");

const hashOf = (text) => ethers.sha256(ethers.toUtf8Bytes(text));
const gasOf = async (pending) => (await (await pending).wait()).gasUsed;
const reverts = async (pending) => {
  try {
    await (await pending).wait();
    return false;
  } catch {
    return true;
  }
};

async function deploy(name) {
  const contract = await (await ethers.getContractFactory(name)).deploy();
  const receipt = await contract.deploymentTransaction().wait();
  return { contract, gas: receipt.gasUsed };
}

/** Deployment and per-call gas for a registry with the production interface. */
async function measureRegistry(name, issuer) {
  const { contract: registry, gas: deployment } = await deploy(name);
  const bytecode = await ethers.provider.getCode(await registry.getAddress());
  const hash = hashOf("c0");
  const result = { deployment, bytecodeBytes: (bytecode.length - 2) / 2 };
  result.authorizeIssuer = await gasOf(registry.authorizeIssuer(issuer.address));
  result.registerCredential = await gasOf(registry.connect(issuer).registerCredential(hash));
  result.isCredentialValid = await registry.isCredentialValid.estimateGas(hash);
  result.getCredential = await registry.getCredential.estimateGas(hash);
  result.revokeCredential = await gasOf(registry.connect(issuer).revokeCredential(hash));
  result.deauthorizeIssuer = await gasOf(registry.deauthorizeIssuer(issuer.address));
  return result;
}

/** Registration gas as the registry grows. */
async function measureGrowth(issuer, count) {
  const { contract: registry } = await deploy("CredentialRegistry");
  await gasOf(registry.authorizeIssuer(issuer.address));
  const gas = [];
  for (let i = 0; i < count; i++) {
    gas.push(await gasOf(registry.connect(issuer).registerCredential(hashOf(`c${i}`))));
  }
  const sorted = [...gas].sort((a, b) => Number(a - b));
  return { count, first: gas[0], last: gas[count - 1], min: sorted[0], max: sorted[count - 1] };
}

/** Security behaviour discussed in the report. */
async function probeBehaviour(first, second) {
  const { contract: registry } = await deploy("CredentialRegistry");
  await gasOf(registry.authorizeIssuer(first.address));
  await gasOf(registry.authorizeIssuer(second.address));
  await gasOf(registry.connect(first).registerCredential(hashOf("own")));
  await gasOf(registry.deauthorizeIssuer(first.address));
  await gasOf(registry.connect(first).revokeCredential(hashOf("own")));
  await gasOf(registry.connect(second).registerCredential(hashOf("taken")));
  await gasOf(registry.authorizeIssuer(first.address));
  return {
    deauthorizedIssuerCanRevoke: (await registry.getCredential(hashOf("own"))).revoked,
    secondRegistrationOfADigestReverts: await reverts(registry.connect(first).registerCredential(hashOf("taken"))),
  };
}

async function main() {
  const [, issuer, other] = await ethers.getSigners();

  console.log("\nCustom errors (production) vs require strings");
  const custom = await measureRegistry("CredentialRegistry", issuer);
  const strings = await measureRegistry("StrRegistry", issuer);
  console.table(
    Object.fromEntries(
      Object.keys(custom).map((key) => [key, { customErrors: Number(custom[key]), requireStrings: Number(strings[key]) }])
    )
  );
  const saving = (100 * Number(strings.deployment - custom.deployment)) / Number(strings.deployment);
  console.log(`Deployment gas saved by custom errors: ${saving.toFixed(1)}%`);

  console.log("\nStorage layout and batch anchoring");
  const { contract: packed } = await deploy("PackedRegistry");
  await gasOf(packed.authorizeIssuer(issuer.address));
  const packedRegister = await gasOf(packed.connect(issuer).registerCredential(hashOf("c0")));
  const { contract: merkle } = await deploy("MerkleAnchor");
  await gasOf(merkle.authorizeIssuer(issuer.address));
  const anchor = await gasOf(merkle.connect(issuer).anchor(hashOf("root")));
  console.table({
    "register (current layout)": { gas: Number(custom.registerCredential) },
    "register (packed record)": { gas: Number(packedRegister) },
    "anchor one Merkle root": { gas: Number(anchor) },
    "per credential, batch of 500": { gas: Math.round(Number(anchor) / 500) },
  });

  console.log("\nRegistration gas as the registry grows");
  const growth = await measureGrowth(issuer, 1000);
  console.table(Object.fromEntries(Object.entries(growth).map(([key, value]) => [key, Number(value)])));

  console.log("\nSecurity behaviour");
  console.table(await probeBehaviour(issuer, other));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
