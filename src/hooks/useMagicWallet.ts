import { useState, useCallback } from 'react';
import { useMagic } from './MagicProvider';
import { RhinestoneSDK, walletClientToAccount } from '@rhinestone/sdk';
import { createWalletClient, custom } from 'viem';
import { toAccount } from 'viem/accounts';
import type { SignableMessage, TypedDataDefinition } from 'viem';

// Magic RPC requires BigInts as decimal strings
function serializeBigInts(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'bigint') return obj.toString(10);
  if (Array.isArray(obj)) return obj.map(serializeBigInts);
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const key in obj) {
      result[key] = serializeBigInts((obj as Record<string, unknown>)[key]);
    }
    return result;
  }
  return obj;
}

export function useMagicWallet() {
  const { magic } = useMagic();
  const [rhinestoneAccount, setRhinestoneAccount] = useState<Awaited<ReturnType<RhinestoneSDK['createAccount']>> | null>(null);
  const [magicAddress, setMagicAddress] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const initializeRhinestoneAccount = useCallback(async (address: string) => {
    if (!magic) return;

    setIsLoading(true);

    try {
      const walletClient = createWalletClient({
        account: address as `0x${string}`,
        transport: custom(magic.rpcProvider as any),
      });

      const wrappedWalletClient = walletClientToAccount(walletClient);

      // Use toAccount to create a proper viem account with BigInt serialization for Magic
      const account = toAccount({
        address: wrappedWalletClient.address,
        async signMessage({ message }: { message: SignableMessage }) {
          return wrappedWalletClient.signMessage({ message });
        },
        async signTransaction(transaction: any) {
          return wrappedWalletClient.signTransaction(transaction);
        },
        async signTypedData(typedData: TypedDataDefinition<any, any>) {
          const serialized = serializeBigInts(typedData);
          return wrappedWalletClient.signTypedData(serialized as any);
        },
      });

      const rhinestone = new RhinestoneSDK({
        apiKey: import.meta.env.VITE_RHINESTONE_API_KEY,
      });

      const rhinestoneAccount = await rhinestone.createAccount({
        owners: {
          type: 'ecdsa',
          accounts: [account],
        },
      });

      setRhinestoneAccount(rhinestoneAccount);
      setMagicAddress(address);
      setIsConnected(true);
    } catch (error) {
      console.error('Failed to initialize Rhinestone account:', error);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, [magic]);

  const disconnect = useCallback(() => {
    setRhinestoneAccount(null);
    setMagicAddress(null);
    setIsConnected(false);
  }, []);

  return {
    rhinestoneAccount,
    magicAddress,
    isConnected,
    isLoading,
    initializeRhinestoneAccount,
    disconnect,
  };
}
