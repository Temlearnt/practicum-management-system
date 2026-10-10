// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title PracticumManager
 * @dev Manages practicum courses, quota, schedule, and assistant assignments.
 */
contract PracticumManager is AccessControl {
    bytes32 public constant LECTURER_ROLE = keccak256("LECTURER_ROLE");
    bytes32 public constant ASSISTANT_ROLE = keccak256("ASSISTANT_ROLE");

    enum PracticumStatus { DRAFT, ACTIVE, CLOSED, CANCELLED }

    struct Practicum {
        string code;
        string name;
        uint256 quota;
        uint256 registeredCount;
        uint256 fee; // in IDR (units of 1 IDR or cents)
        PracticumStatus status;
        address lecturer;
        uint256 createdAt;
    }

    uint256 public nextPracticumId = 1;
    mapping(uint256 => Practicum) public practicums;
    mapping(string => uint256) public codeToId;
    mapping(uint256 => mapping(address => bool)) public practicumAssistants;

    event PracticumCreated(uint256 indexed id, string code, string name, uint256 quota, uint256 fee, address lecturer);
    event PracticumStatusChanged(uint256 indexed id, PracticumStatus status);
    event AssistantAssigned(uint256 indexed id, address indexed assistant);
    event QuotaUpdated(uint256 indexed id, uint256 oldQuota, uint256 newQuota);

    constructor(address defaultAdmin) {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
    }

    function createPracticum(
        string calldata code,
        string calldata name,
        uint256 quota,
        uint256 fee,
        address lecturer
    ) external onlyRole(DEFAULT_ADMIN_ROLE) returns (uint256) {
        require(bytes(code).length > 0, "Code required");
        require(codeToId[code] == 0, "Code already exists");
        require(quota > 0, "Quota must be > 0");

        uint256 id = nextPracticumId++;
        practicums[id] = Practicum({
            code: code,
            name: name,
            quota: quota,
            registeredCount: 0,
            fee: fee,
            status: PracticumStatus.ACTIVE,
            lecturer: lecturer,
            createdAt: block.timestamp
        });

        codeToId[code] = id;
        if (lecturer != address(0)) {
            _grantRole(LECTURER_ROLE, lecturer);
        }

        emit PracticumCreated(id, code, name, quota, fee, lecturer);
        return id;
    }

    function updateStatus(uint256 id, PracticumStatus status) external {
        Practicum storage p = practicums[id];
        require(p.createdAt > 0, "Practicum not found");
        require(
            hasRole(DEFAULT_ADMIN_ROLE, msg.sender) || (msg.sender == p.lecturer && hasRole(LECTURER_ROLE, msg.sender)),
            "Unauthorized"
        );
        p.status = status;
        emit PracticumStatusChanged(id, status);
    }

    function incrementRegistration(uint256 id) external returns (bool) {
        Practicum storage p = practicums[id];
        require(p.createdAt > 0, "Practicum not found");
        require(p.status == PracticumStatus.ACTIVE, "Practicum not active");
        require(p.registeredCount < p.quota, "Quota full");
        p.registeredCount++;
        return true;
    }

    function assignAssistant(uint256 id, address assistant) external {
        Practicum storage p = practicums[id];
        require(p.createdAt > 0, "Practicum not found");
        require(
            hasRole(DEFAULT_ADMIN_ROLE, msg.sender) || msg.sender == p.lecturer,
            "Unauthorized"
        );
        practicumAssistants[id][assistant] = true;
        _grantRole(ASSISTANT_ROLE, assistant);
        emit AssistantAssigned(id, assistant);
    }

    function getPracticum(uint256 id) external view returns (Practicum memory) {
        require(practicums[id].createdAt > 0, "Practicum not found");
        return practicums[id];
    }
}
