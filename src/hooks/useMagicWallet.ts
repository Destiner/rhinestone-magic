import { useState, useCallback } from 'react';
import { useMagic } from './MagicProvider';
import { RhinestoneSDK, walletClientToAccount } from '@rhinestone/sdk';
import { createWalletClient, custom, hashTypedData } from 'viem';
import { toAccount } from 'viem/accounts';
import type { SignableMessage, TypedDataDefinition } from 'viem';

// Convert BigInts to decimal strings for JSON serialization (Magic RPC compatibility)
function serializeBigInts(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (typeof obj === 'bigint') {
    return obj.toString(10);
  }
  if (Array.isArray(obj)) {
    return obj.map(serializeBigInts);
  }
  if (typeof obj === 'object') {
    const result: any = {};
    for (const key in obj) {
      result[key] = serializeBigInts(obj[key]);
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
      console.log('[useMagicWallet] Creating wallet client for address:', address);

      const walletClient = createWalletClient({
        account: address as `0x${string}`,
        transport: custom(magic.rpcProvider as any),
      });

      console.log('[useMagicWallet] Wallet client created, wrapping with walletClientToAccount...');
      const wrappedWalletClient = walletClientToAccount(walletClient);
      console.log('[useMagicWallet] Wrapped wallet client:', wrappedWalletClient);

      // Create a logging wrapper around the account
      const loggingAccount = toAccount({
        address: wrappedWalletClient.address,
        async signMessage({ message }: { message: SignableMessage }) {
          console.log('[Account.signMessage] Called with message:', message);
          try {
            const result = await wrappedWalletClient.signMessage({ message });
            console.log('[Account.signMessage] Success:', result);
            return result;
          } catch (error) {
            console.error('[Account.signMessage] Error:', error);
            throw error;
          }
        },
        async signTransaction(transaction: any) {
          console.log('[Account.signTransaction] Called with:', transaction);
          try {
            const result = await wrappedWalletClient.signTransaction(transaction);
            console.log('[Account.signTransaction] Success:', result);
            return result;
          } catch (error) {
            console.error('[Account.signTransaction] Error:', error);
            throw error;
          }
        },
        async signTypedData(typedData: TypedDataDefinition<any, any>) {
          console.log('[Account.signTypedData] Called with:', JSON.stringify(typedData, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2));
          try {
            // Serialize BigInts to strings for Magic RPC compatibility (123n -> "123")
            const serializedTypedData = serializeBigInts(typedData);
            console.log('[Account.signTypedData] Serialized data:', JSON.stringify(serializedTypedData, null, 2));

            const result = await wrappedWalletClient.signTypedData(serializedTypedData as any);
            console.log('[Account.signTypedData] Success:', result);
            return result;
          } catch (error) {
            console.error('[Account.signTypedData] Error:', error);
            throw error;
          }
        },
      });

      console.log('[useMagicWallet] Creating RhinestoneSDK...');
      const rhinestone = new RhinestoneSDK({
        apiKey: import.meta.env.VITE_RHINESTONE_API_KEY,
      });

      console.log('[useMagicWallet] Creating account with logging wrapper...');
      const account = await rhinestone.createAccount({
        owners: {
          type: 'ecdsa',
          accounts: [loggingAccount],
        },
      });
      console.log('[useMagicWallet] Rhinestone account created:', account.getAddress());

      setRhinestoneAccount(account);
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
