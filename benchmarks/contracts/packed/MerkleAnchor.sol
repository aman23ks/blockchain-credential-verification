// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../access/RegistryAccessControl.sol";

/**
 * @title MerkleAnchor
 * @notice Benchmark-only contract that measures the cost of batch issuance: an
 *         authorized issuer stores one Merkle root for a whole batch of credentials.
 * @dev Not part of the deployed system. It does not verify Merkle proofs or revoke
 *      individual credentials. Issuer roles are inherited from {RegistryAccessControl}
 *      so that the access check costs the same as in the production registry.
 */
contract MerkleAnchor is RegistryAccessControl {
    /// @notice Issuer that anchored each root; the zero address means "not anchored".
    mapping(bytes32 => address) public rootIssuer;

    /// @notice Emitted once for every anchored batch.
    event RootAnchored(bytes32 indexed root, address indexed issuer);

    /// @notice A root can be anchored only once, so its issuer cannot be overwritten.
    error RootAlreadyAnchored(bytes32 root);

    /// @dev The deployer becomes the owner, as in the production registry.
    constructor() RegistryAccessControl(msg.sender) {}

    /**
     * @notice Anchors the Merkle root of a batch of credential hashes.
     * @param root Root of a Merkle tree built off-chain over the batch.
     */
    function anchor(bytes32 root) external onlyAuthorizedIssuer {
        if (rootIssuer[root] != address(0)) revert RootAlreadyAnchored(root);
        rootIssuer[root] = msg.sender;
        emit RootAnchored(root, msg.sender);
    }
}
