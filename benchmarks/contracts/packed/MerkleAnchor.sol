// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "../access/RegistryAccessControl.sol";
contract MerkleAnchor is RegistryAccessControl {
    mapping(bytes32 => address) public rootIssuer;
    event RootAnchored(bytes32 indexed root, address indexed issuer);
    constructor() RegistryAccessControl(msg.sender) {}
    function anchor(bytes32 root) external onlyAuthorizedIssuer {
        require(rootIssuer[root] == address(0));
        rootIssuer[root] = msg.sender;
        emit RootAnchored(root, msg.sender);
    }
}
