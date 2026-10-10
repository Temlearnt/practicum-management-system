// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title GradeRegistry
 * @dev Manages grades recorded on-chain, calculating final scores and ensuring tamper-proof academic records.
 */
contract GradeRegistry is AccessControl {
    bytes32 public constant LECTURER_ROLE = keccak256("LECTURER_ROLE");
    bytes32 public constant ASSISTANT_ROLE = keccak256("ASSISTANT_ROLE");

    struct Grade {
        uint256 registrationId;
        address studentWallet;
        uint256 pretestScore; // scaled by 100 (e.g. 85.50 -> 8550)
        uint256 reportScore;
        uint256 examScore;
        uint256 finalScore;
        string letterGrade;
        bool isPassed;
        string feedbackIpfsHash;
        address gradedBy;
        uint256 submittedAt;
        uint256 revisedAt;
        string revisionReason;
    }

    // registrationId => Grade
    mapping(uint256 => Grade) public grades;

    event GradeSubmitted(
        uint256 indexed registrationId,
        address indexed studentWallet,
        uint256 finalScore,
        string letterGrade,
        bool isPassed,
        address indexed gradedBy
    );
    event GradeRevised(
        uint256 indexed registrationId,
        uint256 oldFinalScore,
        uint256 newFinalScore,
        string reason,
        address indexed revisedBy
    );

    constructor(address defaultAdmin) {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
    }

    function calculateFinalScore(
        uint256 pretest,
        uint256 report,
        uint256 exam,
        uint256 pretestWeight, // percentage basis (e.g. 20 for 20%)
        uint256 reportWeight,  // 40
        uint256 examWeight     // 40
    ) public pure returns (uint256) {
        return (pretest * pretestWeight + report * reportWeight + exam * examWeight) / 100;
    }

    function determineLetterGrade(uint256 score) public pure returns (string memory, bool) {
        // Scores scaled x100 (8000 = 80.00)
        if (score >= 8000) return ("A", true);
        if (score >= 7000) return ("B", true);
        if (score >= 6000) return ("C", true);
        if (score >= 5000) return ("D", false);
        return ("E", false);
    }

    function submitGrade(
        uint256 registrationId,
        address studentWallet,
        uint256 pretestScore,
        uint256 reportScore,
        uint256 examScore,
        string calldata feedbackIpfsHash
    ) external returns (uint256) {
        require(
            hasRole(DEFAULT_ADMIN_ROLE, msg.sender) ||
            hasRole(LECTURER_ROLE, msg.sender) ||
            hasRole(ASSISTANT_ROLE, msg.sender),
            "Unauthorized"
        );
        require(grades[registrationId].submittedAt == 0, "Grade already exists, use reviseGrade");

        uint256 finalScore = calculateFinalScore(pretestScore, reportScore, examScore, 20, 40, 40);
        (string memory letterGrade, bool isPassed) = determineLetterGrade(finalScore);

        grades[registrationId] = Grade({
            registrationId: registrationId,
            studentWallet: studentWallet,
            pretestScore: pretestScore,
            reportScore: reportScore,
            examScore: examScore,
            finalScore: finalScore,
            letterGrade: letterGrade,
            isPassed: isPassed,
            feedbackIpfsHash: feedbackIpfsHash,
            gradedBy: msg.sender,
            submittedAt: block.timestamp,
            revisedAt: 0,
            revisionReason: ""
        });

        emit GradeSubmitted(registrationId, studentWallet, finalScore, letterGrade, isPassed, msg.sender);
        return finalScore;
    }

    function reviseGrade(
        uint256 registrationId,
        uint256 pretestScore,
        uint256 reportScore,
        uint256 examScore,
        string calldata revisionReason
    ) external {
        require(
            hasRole(DEFAULT_ADMIN_ROLE, msg.sender) || hasRole(LECTURER_ROLE, msg.sender),
            "Only admin or lecturer can revise grades"
        );
        Grade storage g = grades[registrationId];
        require(g.submittedAt > 0, "Grade not found");

        uint256 oldFinalScore = g.finalScore;
        uint256 newFinalScore = calculateFinalScore(pretestScore, reportScore, examScore, 20, 40, 40);
        (string memory letterGrade, bool isPassed) = determineLetterGrade(newFinalScore);

        g.pretestScore = pretestScore;
        g.reportScore = reportScore;
        g.examScore = examScore;
        g.finalScore = newFinalScore;
        g.letterGrade = letterGrade;
        g.isPassed = isPassed;
        g.revisedAt = block.timestamp;
        g.revisionReason = revisionReason;

        emit GradeRevised(registrationId, oldFinalScore, newFinalScore, revisionReason, msg.sender);
    }

    function getGrade(uint256 registrationId) external view returns (Grade memory) {
        require(grades[registrationId].submittedAt > 0, "Grade not found");
        return grades[registrationId];
    }
}
