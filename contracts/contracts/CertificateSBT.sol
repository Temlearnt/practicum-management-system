// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title CertificateSBT
 * @dev Soulbound Token (SBT) for practicum graduation certificate.
 * Cannot be transferred once minted (EIP-4973/Soulbound pattern).
 */
contract CertificateSBT is ERC721URIStorage, AccessControl {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    enum CertificateStatus { VALID, REVOKED }

    struct CertificateInfo {
        uint256 practicumId;
        string nim;
        uint256 finalScore;
        string letterGrade;
        CertificateStatus status;
        uint256 issuedAt;
        uint256 revokedAt;
        string revokeReason;
    }

    uint256 private _nextTokenId = 1;
    mapping(uint256 => CertificateInfo) public certificates;
    mapping(address => uint256[]) public studentCertificates;

    event CertificateIssued(uint256 indexed tokenId, address indexed student, uint256 indexed practicumId, string tokenURI);
    event CertificateRevoked(uint256 indexed tokenId, string reason);

    constructor(address defaultAdmin) ERC721("PraktikumChain Certificate", "PKMCERT") {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
        _grantRole(ISSUER_ROLE, defaultAdmin);
    }

    function issueCertificate(
        address to,
        uint256 practicumId,
        string calldata nim,
        uint256 finalScore,
        string calldata letterGrade,
        string calldata tokenURI
    ) external onlyRole(ISSUER_ROLE) returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURI);

        certificates[tokenId] = CertificateInfo({
            practicumId: practicumId,
            nim: nim,
            finalScore: finalScore,
            letterGrade: letterGrade,
            status: CertificateStatus.VALID,
            issuedAt: block.timestamp,
            revokedAt: 0,
            revokeReason: ""
        });

        studentCertificates[to].push(tokenId);
        emit CertificateIssued(tokenId, to, practicumId, tokenURI);
        return tokenId;
    }

    function revokeCertificate(uint256 tokenId, string calldata reason) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(certificates[tokenId].issuedAt > 0, "Certificate not found");
        require(certificates[tokenId].status == CertificateStatus.VALID, "Already revoked");

        certificates[tokenId].status = CertificateStatus.REVOKED;
        certificates[tokenId].revokedAt = block.timestamp;
        certificates[tokenId].revokeReason = reason;

        emit CertificateRevoked(tokenId, reason);
    }

    /**
     * @dev Enforce Soulbound property: prevent transfers after minting.
     */
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        // Minting is allowed (from == address(0)), but transfers (from != address(0)) are disallowed.
        if (from != address(0) && to != address(0)) {
            revert("Soulbound: Certificate cannot be transferred");
        }
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721URIStorage, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
