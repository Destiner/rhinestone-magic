import { useState } from 'react';
import { useMagic } from './hooks/MagicProvider';
import { useMagicWallet } from './hooks/useMagicWallet';
import { baseSepolia, optimismSepolia } from 'viem/chains';
import type { Hex } from 'viem';
import { createWalletClient, custom } from 'viem';
import { mainnet } from 'viem/chains';

function MagicWalletDashboard() {
  const { magic } = useMagic();
  const { rhinestoneAccount, magicAddress, isConnected, isLoading, initializeRhinestoneAccount, disconnect } = useMagicWallet();
  const [email, setEmail] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [txLoading, setTxLoading] = useState(false);
  const [txResult, setTxResult] = useState<string | null>(null);
  const [signResult, setSignResult] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!magic || !email) return;

    setLoginLoading(true);
    try {
      // Login with Magic
      await magic.auth.loginWithEmailOTP({ email });

      // Get the user's address after login
      const accounts = await magic.rpcProvider.request({ method: 'eth_accounts' }) as string[];
      if (accounts[0]) {
        await initializeRhinestoneAccount(accounts[0]);
      }
    } catch (error) {
      console.error('Login failed:', error);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!magic) return;

    try {
      await magic.user.logout();
      disconnect();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handlePersonalSign = async () => {
    if (!magic || !magicAddress) return;
    setSignResult(null);

    try {
      console.log('[PersonalSign] Starting...');
      const message = 'Hello from Rhinestone + Magic!';

      const result = await magic.rpcProvider.request({
        method: 'personal_sign',
        params: [message, magicAddress],
      });

      console.log('[PersonalSign] Success:', result);
      setSignResult(`personal_sign: ${result}`);
    } catch (error) {
      console.error('[PersonalSign] Failed:', error);
      setSignResult(`personal_sign failed: ${error}`);
    }
  };

  const handleEthSign = async () => {
    if (!magic || !magicAddress) return;
    setSignResult(null);

    try {
      console.log('[EthSign] Starting...');
      const message = '0x48656c6c6f21'; // "Hello!" in hex

      const result = await magic.rpcProvider.request({
        method: 'eth_sign',
        params: [magicAddress, message],
      });

      console.log('[EthSign] Success:', result);
      setSignResult(`eth_sign: ${result}`);
    } catch (error) {
      console.error('[EthSign] Failed:', error);
      setSignResult(`eth_sign failed: ${error}`);
    }
  };

  const handleTypedDataSign = async () => {
    if (!magic || !magicAddress) return;
    setSignResult(null);

    try {
      console.log('[TypedDataSign] Starting...');

      const typedData = {
        types: {
          EIP712Domain: [
            { name: 'name', type: 'string' },
            { name: 'version', type: 'string' },
            { name: 'chainId', type: 'uint256' },
          ],
          Message: [
            { name: 'content', type: 'string' },
          ],
        },
        primaryType: 'Message',
        domain: {
          name: 'Test App',
          version: '1',
          chainId: 11155111,
        },
        message: {
          content: 'Hello from typed data!',
        },
      };

      const result = await magic.rpcProvider.request({
        method: 'eth_signTypedData_v4',
        params: [magicAddress, JSON.stringify(typedData)],
      });

      console.log('[TypedDataSign] Success:', result);
      setSignResult(`eth_signTypedData_v4: ${result}`);
    } catch (error) {
      console.error('[TypedDataSign] Failed:', error);
      setSignResult(`eth_signTypedData_v4 failed: ${error}`);
    }
  };

  const handleViemSign = async () => {
    if (!magic || !magicAddress) return;
    setSignResult(null);

    try {
      console.log('[ViemSign] Creating wallet client...');
      const walletClient = createWalletClient({
        account: magicAddress as `0x${string}`,
        chain: mainnet,
        transport: custom(magic.rpcProvider as any),
      });

      console.log('[ViemSign] Signing message via viem...');
      const signature = await walletClient.signMessage({
        message: 'Hello from viem!',
      });

      console.log('[ViemSign] Success:', signature);
      setSignResult(`viem signMessage: ${signature}`);
    } catch (error) {
      console.error('[ViemSign] Failed:', error);
      setSignResult(`viem signMessage failed: ${error}`);
    }
  };

  const handleCrossChainIntent = async () => {
    if (!rhinestoneAccount) return;

    setTxLoading(true);
    setTxResult(null);

    try {
      console.log('[Intent] Starting cross-chain intent...');
      console.log('[Intent] Source chains:', [baseSepolia.id]);
      console.log('[Intent] Target chain:', optimismSepolia.id);
      console.log('[Intent] Rhinestone account address:', rhinestoneAccount.getAddress());

      const txParams = {
        sourceChains: [baseSepolia],
        targetChain: optimismSepolia,
        calls: [
          {
            to: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045' as Hex,
            value: 0n,
            data: '0xdeadbeef' as Hex,
          },
        ],
        sponsored: true,
      };
      console.log('[Intent] Transaction params:', JSON.stringify(txParams, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2));

      console.log('[Intent] Calling sendTransaction...');
      const transaction = await rhinestoneAccount.sendTransaction(txParams);

      console.log('[Intent] Transaction submitted:', transaction);
      setTxResult(`Transaction submitted! ID: ${transaction.id.toString()}`);

      console.log('[Intent] Waiting for execution...');
      const result = await rhinestoneAccount.waitForExecution(transaction);
      console.log('[Intent] Transaction result:', result);
      setTxResult(`Transaction executed! Result: ${JSON.stringify(result, (_, v) => typeof v === 'bigint' ? v.toString() : v)}`);
    } catch (error) {
      console.error('[Intent] Transaction failed:', error);
      console.error('[Intent] Error details:', {
        name: (error as any)?.name,
        message: (error as any)?.message,
        cause: (error as any)?.cause,
        details: (error as any)?.details,
        stack: (error as any)?.stack,
      });
      setTxResult(`Transaction failed: ${error}`);
    } finally {
      setTxLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <p>Setting up your global wallet...</p>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.title}>Rhinestone + Magic</h1>
          <p style={styles.subtitle}>Sign in with your email to create a cross-chain smart account</p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            style={styles.input}
          />
          <button
            onClick={handleLogin}
            disabled={loginLoading || !email}
            style={styles.button}
          >
            {loginLoading ? 'Signing in...' : 'Sign in with Magic'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Connected!</h1>
        <div style={styles.info}>
          <p><strong>Magic Address:</strong></p>
          <code style={styles.code}>{magicAddress}</code>
        </div>
        <div style={styles.info}>
          <p><strong>Smart Account:</strong></p>
          <code style={styles.code}>{rhinestoneAccount?.getAddress()}</code>
        </div>
        <p style={styles.subtitle}>Ready for cross-chain transactions!</p>

        <div style={styles.intentSection}>
          <h3 style={styles.sectionTitle}>Signature Tests</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <button onClick={handlePersonalSign} style={{ ...styles.button, flex: '1', minWidth: '120px' }}>
              personal_sign
            </button>
            <button onClick={handleEthSign} style={{ ...styles.button, flex: '1', minWidth: '120px' }}>
              eth_sign
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button onClick={handleTypedDataSign} style={{ ...styles.button, flex: '1', minWidth: '120px' }}>
              signTypedData_v4
            </button>
            <button onClick={handleViemSign} style={{ ...styles.button, flex: '1', minWidth: '120px' }}>
              viem signMessage
            </button>
          </div>
          {signResult && (
            <div style={{ ...styles.resultBox, marginTop: '0.5rem' }}>
              <code style={styles.code}>{signResult}</code>
            </div>
          )}
        </div>

        <div style={styles.intentSection}>
          <h3 style={styles.sectionTitle}>Cross-Chain Intent</h3>
          <p style={styles.intentInfo}>
            Base Sepolia → Optimism Sepolia<br />
            Target: 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045<br />
            Data: 0xdeadbeef (sponsored)
          </p>
          <button
            onClick={handleCrossChainIntent}
            disabled={txLoading}
            style={styles.button}
          >
            {txLoading ? 'Sending...' : 'Send Cross-Chain Intent'}
          </button>
          {txResult && (
            <div style={styles.resultBox}>
              <code style={styles.code}>{txResult}</code>
            </div>
          )}
        </div>

        <button onClick={handleLogout} style={styles.buttonSecondary}>
          Logout
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  card: {
    backgroundColor: 'white',
    padding: '2rem',
    borderRadius: '12px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    maxWidth: '400px',
    width: '100%',
    textAlign: 'center',
  },
  title: {
    margin: '0 0 0.5rem 0',
    fontSize: '1.5rem',
    color: '#333',
  },
  subtitle: {
    color: '#666',
    marginBottom: '1.5rem',
  },
  input: {
    width: '100%',
    padding: '0.75rem',
    fontSize: '1rem',
    border: '1px solid #ddd',
    borderRadius: '8px',
    marginBottom: '1rem',
    boxSizing: 'border-box',
  },
  button: {
    width: '100%',
    padding: '0.75rem',
    fontSize: '1rem',
    backgroundColor: '#6366f1',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  buttonSecondary: {
    width: '100%',
    padding: '0.75rem',
    fontSize: '1rem',
    backgroundColor: '#e5e5e5',
    color: '#333',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginTop: '1rem',
  },
  info: {
    textAlign: 'left',
    marginBottom: '1rem',
  },
  code: {
    display: 'block',
    padding: '0.5rem',
    backgroundColor: '#f5f5f5',
    borderRadius: '4px',
    fontSize: '0.75rem',
    wordBreak: 'break-all',
  },
  intentSection: {
    marginTop: '1.5rem',
    marginBottom: '1rem',
    padding: '1rem',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    textAlign: 'left',
  },
  sectionTitle: {
    margin: '0 0 0.5rem 0',
    fontSize: '1rem',
    color: '#333',
  },
  intentInfo: {
    fontSize: '0.8rem',
    color: '#666',
    marginBottom: '1rem',
    lineHeight: '1.5',
  },
  resultBox: {
    marginTop: '1rem',
    padding: '0.5rem',
    backgroundColor: '#e8f5e9',
    borderRadius: '4px',
  },
};

export default MagicWalletDashboard;
