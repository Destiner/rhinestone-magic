import { Magic } from 'magic-sdk';
import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from 'react';

type MagicContextType = {
  magic: Magic | null;
};

const MagicContext = createContext<MagicContextType>({
  magic: null,
});

export const useMagic = () => useContext(MagicContext);

const MagicProvider = ({ children }: { children: ReactNode }) => {
  const [magic, setMagic] = useState<Magic | null>(null);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_MAGIC_API_KEY;
    if (apiKey) {
      const magicInstance = new Magic(apiKey, {
        network: {
          rpcUrl: 'https://rpc2.sepolia.org/',
          chainId: 11155111, // Ethereum Sepolia
        },
      });
      setMagic(magicInstance);
    }
  }, []);

  const value = useMemo(() => ({ magic }), [magic]);

  return <MagicContext.Provider value={value}>{children}</MagicContext.Provider>;
};

export default MagicProvider;
