// Used only by run.js, which copies this file into benchmarks/.work/.
require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: process.env.OPT === "1", runs: 200 } },
  },
};
