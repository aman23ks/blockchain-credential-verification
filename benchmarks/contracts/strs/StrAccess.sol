// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../interfaces/IRegistryAccessControl.sol";

/**
 * @title RegistryAccessControl
 * @notice Reusable role-based access control: one owner and a set of authorized issuers.
 * @dev Kept separate from the credential logic so each module can be read and
 *      tested on its own. All failures use custom errors.
 */
abstract contract StrAccess is IRegistryAccessControl {
    address private _owner;
    address private _pendingOwner;
    mapping(address => bool) private _authorizedIssuers;

    modifier onlyOwner() {
        require(!(msg.sender != _owner), "Only owner can perform this action");
        _;
    }

    modifier onlyAuthorizedIssuer() {
        require(!(!_authorizedIssuers[msg.sender]), "Caller is not an authorized issuer");
        _;
    }

    constructor(address initialOwner) {
        require(!(initialOwner == address(0)), "Invalid address");
        _owner = initialOwner;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    // ---------- Ownership (two-step) ----------

    /// @inheritdoc IRegistryAccessControl
    function owner() public view override returns (address) {
        return _owner;
    }

    /// @inheritdoc IRegistryAccessControl
    function pendingOwner() external view override returns (address) {
        return _pendingOwner;
    }

    /**
     * @notice Starts handing the admin role to `newOwner`, who must call
     *         {acceptOwnership} to complete the transfer.
     */
    function transferOwnership(address newOwner) external override onlyOwner {
        require(!(newOwner == address(0)), "Invalid address");
        _pendingOwner = newOwner;
        emit OwnershipTransferStarted(_owner, newOwner);
    }

    /// @notice Completes an ownership transfer started by the current owner.
    function acceptOwnership() external override {
        require(!(msg.sender != _pendingOwner), "Caller is not the pending owner");
        address previousOwner = _owner;
        _owner = msg.sender;
        _pendingOwner = address(0);
        emit OwnershipTransferred(previousOwner, msg.sender);
    }

    // ---------- Issuer management ----------

    /// @notice Authorizes an institution wallet to issue credentials.
    function authorizeIssuer(address issuer) external override onlyOwner {
        require(!(issuer == address(0)), "Invalid address");
        require(!(_authorizedIssuers[issuer]), "Issuer already authorized");
        _authorizedIssuers[issuer] = true;
        emit IssuerAuthorized(issuer);
    }

    /**
     * @notice Removes an institution's authorization.
     * @dev Credentials it registered stay on record but stop validating, which lets
     *      the owner neutralize a compromised issuer key in one transaction.
     */
    function deauthorizeIssuer(address issuer) external override onlyOwner {
        require(!(!_authorizedIssuers[issuer]), "Issuer is not authorized");
        _authorizedIssuers[issuer] = false;
        emit IssuerDeauthorized(issuer);
    }

    /// @inheritdoc IRegistryAccessControl
    function isAuthorizedIssuer(address issuer) public view override returns (bool) {
        return _authorizedIssuers[issuer];
    }
}
