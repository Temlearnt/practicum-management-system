// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IPracticumManager {
    function incrementRegistration(uint256 id) external returns (bool);
}

/**
 * @title RegistrationManager
 * @dev Manages student registration and midtrans payment status verification on-chain.
 */
contract RegistrationManager is AccessControl, ReentrancyGuard {
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    enum RegistrationStatus { PENDING, APPROVED, PAID, ACTIVE, COMPLETED, CANCELLED, REFUNDED }

    struct Registration {
        uint256 practicumId;
        address studentWallet;
        string nim;
        bytes32 dataHash; // keccak256 hash of personal off-chain details
        RegistrationStatus status;
        uint256 registeredAt;
        uint256 paidAt;
    }

    uint256 public nextRegistrationId = 1;
    address public practicumManager;

    mapping(uint256 => Registration) public registrations;
    // keccak256(practicumId, studentWallet) => registrationId
    mapping(bytes32 => uint256) public studentRegistration;

    event Registered(uint256 indexed registrationId, uint256 indexed practicumId, address indexed student, string nim, bytes32 dataHash);
    event PaymentConfirmed(uint256 indexed registrationId, uint256 timestamp);
    event StatusUpdated(uint256 indexed registrationId, RegistrationStatus status);

    constructor(address defaultAdmin, address _practicumManager) {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
        _grantRole(OPERATOR_ROLE, defaultAdmin); // backend operator address
        practicumManager = _practicumManager;
    }

    function setPracticumManager(address _practicumManager) external onlyRole(DEFAULT_ADMIN_ROLE) {
        practicumManager = _practicumManager;
    }

    function register(
        uint256 practicumId,
        string calldata nim,
        bytes32 dataHash
    ) external nonReentrant returns (uint256) {
        bytes32 key = keccak256(abi.encodePacked(practicumId, msg.sender));
        require(studentRegistration[key] == 0, "Already registered for this practicum");

        if (practicumManager != address(0)) {
            bool ok = IPracticumManager(practicumManager).incrementRegistration(practicumId);
            require(ok, "Practicum registration increment failed");
        }

        uint256 id = nextRegistrationId++;
        registrations[id] = Registration({
            practicumId: practicumId,
            studentWallet: msg.sender,
            nim: nim,
            dataHash: dataHash,
            status: RegistrationStatus.PENDING,
            registeredAt: block.timestamp,
            paidAt: 0
        });

        studentRegistration[key] = id;
        emit Registered(id, practicumId, msg.sender, nim, dataHash);
        return id;
    }

    /**
     * @dev Called by backend OPERATOR_ROLE upon receiving verified Midtrans payment webhook
     */
    function confirmPayment(uint256 registrationId) external onlyRole(OPERATOR_ROLE) {
        Registration storage r = registrations[registrationId];
        require(r.registeredAt > 0, "Registration not found");
        require(r.status == RegistrationStatus.PENDING || r.status == RegistrationStatus.APPROVED, "Invalid status");

        r.status = RegistrationStatus.PAID;
        r.paidAt = block.timestamp;
        emit PaymentConfirmed(registrationId, block.timestamp);
    }

    function updateStatus(uint256 registrationId, RegistrationStatus status) external onlyRole(OPERATOR_ROLE) {
        Registration storage r = registrations[registrationId];
        require(r.registeredAt > 0, "Registration not found");
        r.status = status;
        emit StatusUpdated(registrationId, status);
    }

    function getRegistration(uint256 registrationId) external view returns (Registration memory) {
        require(registrations[registrationId].registeredAt > 0, "Not found");
        return registrations[registrationId];
    }
}
