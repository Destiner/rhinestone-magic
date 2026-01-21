import { useState, useCallback } from 'react';
import { useMagic } from './MagicProvider';
import { RhinestoneSDK, walletClientToAccount } from '@rhinestone/sdk';
import { createWalletClient, custom } from 'viem';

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

      const baseAccount = walletClientToAccount(walletClient);

      // Wrap account to serialize BigInts for Magic RPC compatibility
      const account = {
        ...baseAccount,
        signTypedData: async (typedData: Parameters<typeof baseAccount.signTypedData>[0]) => {
          return baseAccount.signTypedData(serializeBigInts(typedData) as typeof typedData);
        },
      };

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
