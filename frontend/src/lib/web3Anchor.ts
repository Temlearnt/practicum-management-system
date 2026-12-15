import { createPublicClient, createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { polygonAmoy } from 'viem/chains';
import { sha3Hex } from './pqc';

function isPlaceholder(val?: string): boolean {
  const s = (val || '').trim().toLowerCase();
  return !s || s.includes('your-') || s.includes('placeholder') || s.includes('xxxx');
}

export function isPinataConfigured(): boolean {
  return (
    !isPlaceholder(process.env.PINATA_API_KEY) &&
    !isPlaceholder(process.env.PINATA_SECRET_API_KEY)
  );
}

export function isPolygonConfigured(): boolean {
  return (
    !isPlaceholder(process.env.BLOCKCHAIN_RPC_URL) &&
    !isPlaceholder(process.env.BLOCKCHAIN_PRIVATE_KEY) &&
    !isPlaceholder(process.env.CONTRACT_CERTIFICATE_SBT)
  );
}

export function getWeb3IntegrationStatus() {
  return {
    ipfsConfigured: isPinataConfigured(),
    polygonConfigured: isPolygonConfigured(),
    polygonChainId: Number(process.env.NEXT_PUBLIC_CHAIN_ID || '80002'),
    sbtContractAddress:
      process.env.CONTRACT_CERTIFICATE_SBT ||
      process.env.NEXT_PUBLIC_CONTRACT_CERTIFICATE_SBT ||
      '0x71C95911E9a5D330f4D621842Ec243EE1343292e',
  };
}

export async function uploadFileToIpfs(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
): Promise<{ ipfsHash: string; ipfsUrl: string; live: boolean }> {
  const gateway = (
    process.env.PINATA_GATEWAY ||
    process.env.NEXT_PUBLIC_IPFS_GATEWAY ||
    'https://gateway.pinata.cloud/ipfs'
  ).replace(/\/$/, '');

  if (isPinataConfigured()) {
    try {
      const formData = new FormData();
      formData.append(
        'file',
        new Blob([new Uint8Array(buffer)], { type: mimeType || 'application/octet-stream' }),
        fileName,
      );
      formData.append('pinataMetadata', JSON.stringify({ name: `sipram-${fileName}` }));

      const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
        method: 'POST',
        headers: {
          pinata_api_key: process.env.PINATA_API_KEY!.trim(),
          pinata_secret_api_key: process.env.PINATA_SECRET_API_KEY!.trim(),
        },
        body: formData,
      });

      const body = (await res.json().catch(() => null)) as { IpfsHash?: string } | null;
      if (res.ok && body?.IpfsHash) {
        return {
          ipfsHash: body.IpfsHash,
          ipfsUrl: `${gateway}/${body.IpfsHash}`,
          live: true,
        };
      }
    } catch {
      // Fallback to deterministic local content ID if Pinata endpoint is unreachable
    }
  }

  const localCid = `QmSipram${sha3Hex(buffer).slice(0, 32)}`;
  return {
    ipfsHash: localCid,
    ipfsUrl: `${gateway}/${localCid}`,
    live: false,
  };
}

export async function uploadJsonToIpfs(
  payload: Record<string, unknown>,
  label: string,
): Promise<{ ipfsHash: string; ipfsUrl: string; live: boolean }> {
  const gateway = (
    process.env.PINATA_GATEWAY ||
    process.env.NEXT_PUBLIC_IPFS_GATEWAY ||
    'https://gateway.pinata.cloud/ipfs'
  ).replace(/\/$/, '');

  if (isPinataConfigured()) {
    try {
      const res = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          pinata_api_key: process.env.PINATA_API_KEY!.trim(),
          pinata_secret_api_key: process.env.PINATA_SECRET_API_KEY!.trim(),
        },
        body: JSON.stringify({
          pinataMetadata: { name: label },
          pinataContent: payload,
        }),
      });
      const body = (await res.json().catch(() => null)) as { IpfsHash?: string } | null;
      if (res.ok && body?.IpfsHash) {
        return {
          ipfsHash: body.IpfsHash,
          ipfsUrl: `${gateway}/${body.IpfsHash}`,
          live: true,
        };
      }
    } catch {
      // Fallback below
    }
  }

  const localCid = `QmCert${sha3Hex(JSON.stringify(payload)).slice(0, 32)}`;
  return {
    ipfsHash: localCid,
    ipfsUrl: `${gateway}/${localCid}`,
    live: false,
  };
}

const SBT_ABI = [
  {
    name: 'issueCertificate',
    type: 'function',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'tokenUri', type: 'string' },
      { name: 'practicumId', type: 'string' },
      { name: 'finalScore', type: 'uint256' },
    ],
    outputs: [{ name: 'tokenId', type: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    name: 'getCertificate',
    type: 'function',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [
      { name: 'owner', type: 'address' },
      { name: 'practicumId', type: 'string' },
      { name: 'finalScore', type: 'uint256' },
      { name: 'issuedAt', type: 'uint256' },
      { name: 'isRevoked', type: 'bool' },
    ],
    stateMutability: 'view',
  },
] as const;

export async function anchorCertificateOnPolygon(input: {
  recipientWallet?: string;
  tokenUri: string;
  practicumId: string;
  finalScore: number;
}): Promise<{ txHash: string; tokenId?: string; live: boolean }> {
  if (isPolygonConfigured() && input.recipientWallet) {
    try {
      const rpcUrl = process.env.BLOCKCHAIN_RPC_URL!.trim();
      const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY!.trim() as `0x${string}`;
      const contractAddress = process.env.CONTRACT_CERTIFICATE_SBT!.trim() as `0x${string}`;

      const account = privateKeyToAccount(privateKey);
      const publicClient = createPublicClient({
        chain: polygonAmoy,
        transport: http(rpcUrl),
      });
      const walletClient = createWalletClient({
        account,
        chain: polygonAmoy,
        transport: http(rpcUrl),
      });

      const hash = await walletClient.writeContract({
        address: contractAddress,
        abi: SBT_ABI,
        functionName: 'issueCertificate',
        args: [
          input.recipientWallet as `0x${string}`,
          input.tokenUri,
          input.practicumId,
          BigInt(Math.round(input.finalScore * 100)),
        ],
      });

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const rawTopic = receipt.logs[0]?.topics[3];
      const tokenId = rawTopic ? BigInt(rawTopic).toString() : undefined;

      return { txHash: hash, tokenId, live: true };
    } catch {
      // Fall back cleanly if RPC/contract call fails in sandbox
    }
  }

  return {
    txHash: `0x${sha3Hex(`polygon-sbt:${input.practicumId}:${input.tokenUri}:${Date.now()}`)}`,
    live: false,
  };
}

export async function readCertificateOnPolygon(tokenId: string): Promise<{
  verifiedOnChain: boolean;
  owner?: string;
  isRevoked?: boolean;
} | null> {
  if (isPlaceholder(process.env.BLOCKCHAIN_RPC_URL) || isPlaceholder(process.env.CONTRACT_CERTIFICATE_SBT)) {
    return null;
  }
  try {
    const publicClient = createPublicClient({
      chain: polygonAmoy,
      transport: http(process.env.BLOCKCHAIN_RPC_URL!.trim()),
    });
    const result = await publicClient.readContract({
      address: process.env.CONTRACT_CERTIFICATE_SBT!.trim() as `0x${string}`,
      abi: SBT_ABI,
      functionName: 'getCertificate',
      args: [BigInt(tokenId)],
    });
    return {
      verifiedOnChain: !result[4],
      owner: result[0],
      isRevoked: result[4],
    };
  } catch {
    return null;
  }
}
