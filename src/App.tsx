import { useState } from 'react';
import { useMagic } from './hooks/MagicProvider';
import { useMagicWallet } from './hooks/useMagicWallet';
import { baseSepolia, optimismSepolia } from 'viem/chains';
import type { Hex } from 'viem';

function MagicWalletDashboard() {
  const { magic } = useMagic();
  const { rhinestoneAccount, magicAddress, isConnected, isLoading, initializeRhinestoneAccount, disconnect } = useMagicWallet();
  const [email, setEmail] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [txLoading, setTxLoading] = useState(false);
  const [txResult, setTxResult] = useState<string | null>(null);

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
    await magic.user.logout();
    disconnect();
  };

  const handleSendIntent = async () => {
    if (!rhinestoneAccount) return;

    setTxLoading(true);
    setTxResult(null);

    try {
      const transaction = await rhinestoneAccount.sendTransaction({
        sourceChains: [baseSepolia],
        targetChain: optimismSepolia,
        calls: [
          {
            to: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045' as Hex,
            value: 0n,
            data: '0x' as Hex,
          },
        ],
        sponsored: true,
      });

      setTxResult(`Submitted! ID: ${transaction.id}`);

      const result = await rhinestoneAccount.waitForExecution(transaction);
      setTxResult(`Executed! Hash: ${result.executionHashes?.[0] || 'N/A'}`);
    } catch (error) {
      setTxResult(`Failed: ${(error as Error).message}`);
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
        <h1 style={styles.title}>Connected</h1>
        <div style={styles.info}>
          <p><strong>Magic EOA:</strong></p>
          <code style={styles.code}>{magicAddress}</code>
        </div>
        <div style={styles.info}>
          <p><strong>Smart Account:</strong></p>
          <code style={styles.code}>{rhinestoneAccount?.getAddress()}</code>
        </div>

        <div style={styles.section}>
          <p style={styles.sectionInfo}>Base Sepolia → Optimism Sepolia</p>
          <button
            onClick={handleSendIntent}
            disabled={txLoading}
            style={styles.button}
          >
            {txLoading ? 'Sending...' : 'Send Intent'}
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
    fontFamily: 'system-ui, sans-serif',
  },
  card: {
    backgroundColor: 'white',
    padding: '2rem',
    borderRadius: '12px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    maxWidth: '400px',
    width: '100%',
  },
  title: {
    margin: '0 0 1rem 0',
    fontSize: '1.5rem',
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
  section: {
    marginTop: '1.5rem',
    marginBottom: '1rem',
    padding: '1rem',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
  },
  sectionInfo: {
    fontSize: '0.9rem',
    color: '#666',
    marginBottom: '1rem',
  },
  resultBox: {
    marginTop: '1rem',
    padding: '0.5rem',
    backgroundColor: '#e8f5e9',
    borderRadius: '4px',
  },
};

export default MagicWalletDashboard;
