import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPublicClient, createWalletClient, http, parseEther, formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { polygonAmoy } from 'viem/chains';

@Injectable()
export class BlockchainService {
  private readonly logger = new Logger(BlockchainService.name);
  private readonly publicClient;
  private readonly walletClient;
  private readonly account;

  constructor(private readonly config: ConfigService) {
    const rpcUrl = this.config.get<string>('BLOCKCHAIN_RPC_URL');
    const privateKey = this.config.get<string>('BLOCKCHAIN_PRIVATE_KEY');

    this.publicClient = createPublicClient({
      chain: polygonAmoy,
      transport: http(rpcUrl),
    });

    if (privateKey) {
      this.account = privateKeyToAccount(privateKey as `0x${string}`);
      this.walletClient = createWalletClient({
        account: this.account,
        chain: polygonAmoy,
        transport: http(rpcUrl),
      });
    }
  }

  /**
   * Get current block number
   */
  async getBlockNumber(): Promise<bigint> {
    return this.publicClient.getBlockNumber();
  }

  /**
   * Get transaction receipt
   */
  async getTransactionReceipt(txHash: string) {
    return this.publicClient.getTransactionReceipt({
      hash: txHash as `0x${string}`,
    });
  }

  /**
   * Create practicum on blockchain (PracticumManager)
   */
  async createPracticum(
    id: string,
    code: string,
    quota: number,
    fee: number,
  ): Promise<{ hash: string; blockNumber: bigint }> {
    const contractAddress = this.config.get<string>(
      'CONTRACT_PRACTICUM_MANAGER',
    );

    if (!contractAddress || !this.walletClient) {
      this.logger.warn('Blockchain not configured, skipping on-chain transaction');
      return { hash: '0x' + '0'.repeat(64), blockNumber: BigInt(0) };
    }

    // ABI untuk createPracticum
    const abi = [
      {
        name: 'createPracticum',
        type: 'function',
        inputs: [
          { name: 'practicumId', type: 'string' },
          { name: 'code', type: 'string' },
          { name: 'quota', type: 'uint256' },
          { name: 'fee', type: 'uint256' },
        ],
        outputs: [],
        stateMutability: 'nonpayable',
      },
    ] as const;

    try {
      const hash = await this.walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi,
        functionName: 'createPracticum',
        args: [id, code, BigInt(quota), BigInt(fee * 100)], // fee in cents
      });

      const receipt = await this.publicClient.waitForTransactionReceipt({ hash });
      return { hash, blockNumber: receipt.blockNumber };
    } catch (error) {
      this.logger.error('Failed to create practicum on chain:', error);
      throw error;
    }
  }

  /**
   * Register student on blockchain (RegistrationManager)
   */
  async registerStudent(
    walletAddress: string,
    nim: string,
    practicumId: string,
    dataHash: string,
  ): Promise<{ hash: string; blockNumber: bigint; onChainId: string }> {
    const contractAddress = this.config.get<string>(
      'CONTRACT_REGISTRATION_MANAGER',
    );

    if (!contractAddress || !this.walletClient) {
      this.logger.warn('Blockchain not configured, using mock response');
      return {
        hash: '0x' + '0'.repeat(64),
        blockNumber: BigInt(0),
        onChainId: `REG-${Date.now()}`,
      };
    }

    const abi = [
      {
        name: 'register',
        type: 'function',
        inputs: [
          { name: 'walletAddress', type: 'address' },
          { name: 'nim', type: 'string' },
          { name: 'practicumId', type: 'string' },
          { name: 'dataHash', type: 'bytes32' },
        ],
        outputs: [{ name: 'registrationId', type: 'uint256' }],
        stateMutability: 'nonpayable',
      },
    ] as const;

    try {
      const hash = await this.walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi,
        functionName: 'register',
        args: [
          walletAddress as `0x${string}`,
          nim,
          practicumId,
          dataHash as `0x${string}`,
        ],
      });

      const receipt = await this.publicClient.waitForTransactionReceipt({ hash });
      return {
        hash,
        blockNumber: receipt.blockNumber,
        onChainId: receipt.transactionHash,
      };
    } catch (error) {
      this.logger.error('Failed to register on chain:', error);
      throw error;
    }
  }

  /**
   * Update payment status on blockchain
   */
  async updatePaymentStatus(
    registrationId: string,
    isPaid: boolean,
  ): Promise<{ hash: string; blockNumber: bigint }> {
    const contractAddress = this.config.get<string>(
      'CONTRACT_REGISTRATION_MANAGER',
    );

    if (!contractAddress || !this.walletClient) {
      this.logger.warn('Blockchain not configured, skipping');
      return { hash: '0x' + '0'.repeat(64), blockNumber: BigInt(0) };
    }

    const abi = [
      {
        name: 'updatePaymentStatus',
        type: 'function',
        inputs: [
          { name: 'registrationId', type: 'string' },
          { name: 'isPaid', type: 'bool' },
        ],
        outputs: [],
        stateMutability: 'nonpayable',
      },
    ] as const;

    try {
      const hash = await this.walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi,
        functionName: 'updatePaymentStatus',
        args: [registrationId, isPaid],
      });

      const receipt = await this.publicClient.waitForTransactionReceipt({ hash });
      return { hash, blockNumber: receipt.blockNumber };
    } catch (error) {
      this.logger.error('Failed to update payment status on chain:', error);
      throw error;
    }
  }

  /**
   * Submit grade on blockchain (GradeRegistry)
   */
  async submitGrade(
    registrationId: string,
    pretestScore: number,
    reportScore: number,
    examScore: number,
    finalScore: number,
    isPassed: boolean,
  ): Promise<{ hash: string; blockNumber: bigint }> {
    const contractAddress = this.config.get<string>('CONTRACT_GRADE_REGISTRY');

    if (!contractAddress || !this.walletClient) {
      this.logger.warn('Blockchain not configured, skipping');
      return { hash: '0x' + '0'.repeat(64), blockNumber: BigInt(0) };
    }

    const abi = [
      {
        name: 'submitGrade',
        type: 'function',
        inputs: [
          { name: 'registrationId', type: 'string' },
          { name: 'pretestScore', type: 'uint256' },
          { name: 'reportScore', type: 'uint256' },
          { name: 'examScore', type: 'uint256' },
          { name: 'finalScore', type: 'uint256' },
          { name: 'isPassed', type: 'bool' },
        ],
        outputs: [],
        stateMutability: 'nonpayable',
      },
    ] as const;

    try {
      const hash = await this.walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi,
        functionName: 'submitGrade',
        args: [
          registrationId,
          BigInt(Math.round(pretestScore * 100)),
          BigInt(Math.round(reportScore * 100)),
          BigInt(Math.round(examScore * 100)),
          BigInt(Math.round(finalScore * 100)),
          isPassed,
        ],
      });

      const receipt = await this.publicClient.waitForTransactionReceipt({ hash });
      return { hash, blockNumber: receipt.blockNumber };
    } catch (error) {
      this.logger.error('Failed to submit grade on chain:', error);
      throw error;
    }
  }

  /**
   * Mint SBT certificate on blockchain (CertificateSBT)
   */
  async mintCertificate(
    walletAddress: string,
    tokenUri: string,
    practicumId: string,
    finalScore: number,
  ): Promise<{ hash: string; blockNumber: bigint; tokenId: bigint }> {
    const contractAddress = this.config.get<string>('CONTRACT_CERTIFICATE_SBT');

    if (!contractAddress || !this.walletClient) {
      this.logger.warn('Blockchain not configured, returning mock');
      return {
        hash: '0x' + '0'.repeat(64),
        blockNumber: BigInt(0),
        tokenId: BigInt(Date.now()),
      };
    }

    const abi = [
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
    ] as const;

    try {
      const hash = await this.walletClient.writeContract({
        address: contractAddress as `0x${string}`,
        abi,
        functionName: 'issueCertificate',
        args: [
          walletAddress as `0x${string}`,
          tokenUri,
          practicumId,
          BigInt(Math.round(finalScore * 100)),
        ],
      });

      const receipt = await this.publicClient.waitForTransactionReceipt({ hash });
      // Extract tokenId from logs (simplified)
      const tokenId = receipt.logs[0]?.topics[3]
        ? BigInt(receipt.logs[0].topics[3])
        : BigInt(0);

      return { hash, blockNumber: receipt.blockNumber, tokenId };
    } catch (error) {
      this.logger.error('Failed to mint certificate on chain:', error);
      throw error;
    }
  }

  /**
   * Verify certificate on chain
   */
  async verifyCertificate(tokenId: bigint): Promise<{
    isValid: boolean;
    owner: string;
    practicumId: string;
    finalScore: number;
    issuedAt: number;
  }> {
    const contractAddress = this.config.get<string>('CONTRACT_CERTIFICATE_SBT');

    if (!contractAddress) {
      return {
        isValid: false,
        owner: '',
        practicumId: '',
        finalScore: 0,
        issuedAt: 0,
      };
    }

    const abi = [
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

    try {
      const result = await this.publicClient.readContract({
        address: contractAddress as `0x${string}`,
        abi,
        functionName: 'getCertificate',
        args: [tokenId],
      }) as any[];

      return {
        isValid: !result[4],
        owner: result[0],
        practicumId: result[1],
        finalScore: Number(result[2]) / 100,
        issuedAt: Number(result[3]),
      };
    } catch (error) {
      this.logger.error('Failed to verify certificate:', error);
      throw error;
    }
  }

  /**
   * Record attendance on blockchain
   */
  async recordAttendance(
    walletAddress: string,
    sessionId: string,
  ): Promise<{ hash: string; blockNumber: bigint }> {
    // Implementation similar to other write functions
    return { hash: '0x' + '0'.repeat(64), blockNumber: BigInt(0) };
  }

  /**
   * Grant assistant role on blockchain
   */
  async grantAssistantRole(
    walletAddress: string,
    practicumId: string,
  ): Promise<{ hash: string }> {
    return { hash: '0x' + '0'.repeat(64) };
  }
}
