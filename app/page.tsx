'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, Send, RefreshCw, AlertCircle, CheckCircle, Globe, Zap } from 'lucide-react';
import { Connection, PublicKey, LAMPORTS_PER_SOL, SystemProgram, Transaction, clusterApiUrl } from '@solana/web3.js';
import { useWallet, ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useMemo } from 'react';

// Import wallet adapter CSS
require('@solana/wallet-adapter-react-ui/styles.css');

const SOLANA_RPC_URL = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';

export default function SolanaWeb3Demo() {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [connection, setConnection] = useState<Connection | null>(null);

  const { publicKey, connected, sendTransaction } = useWallet();

  useEffect(() => {
    setConnection(new Connection(SOLANA_RPC_URL));
  }, []);

  const getBalance = useCallback(async () => {
    if (!connection || !publicKey) return;
    setLoading(true);
    setStatus('Fetching balance...');
    try {
      const lamports = await connection.getBalance(publicKey);
      setBalance(lamports / LAMPORTS_PER_SOL);
      setStatus('Balance updated');
    } catch (error: any) {
      setStatus('Failed to fetch balance: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, [connection, publicKey]);

  const requestAirdrop = useCallback(async () => {
    if (!connection || !publicKey) return;
    setLoading(true);
    setStatus('Requesting airdrop...');
    try {
      const sig = await connection.requestAirdrop(publicKey, LAMPORTS_PER_SOL);
      await connection.confirmTransaction(sig, 'confirmed');
      setStatus('Airdrop successful!');
      await getBalance();
    } catch (error: any) {
      setStatus('Airdrop failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, [connection, publicKey, getBalance]);

  const handleSend = useCallback(async () => {
    if (!connection || !publicKey || !recipientAddress || !sendAmount) return;
    setLoading(true);
    setStatus('Sending transaction...');
    try {
      let toPubkey: PublicKey;
      try {
        toPubkey = new PublicKey(recipientAddress);
      } catch {
        setStatus('Invalid recipient address');
        setLoading(false);
        return;
      }
      
      const amountLamports = Math.floor(Number(sendAmount) * LAMPORTS_PER_SOL);
      if (isNaN(amountLamports) || amountLamports <= 0) {
        setStatus('Invalid amount');
        setLoading(false);
        return;
      }
      
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey,
          lamports: amountLamports,
        })
      );
      
      const signature = await sendTransaction(transaction, connection);
      setStatus(`Transaction sent! Signature: ${signature}`);
      setRecipientAddress('');
      setSendAmount('');
      await getBalance();
    } catch (error: any) {
      setStatus('Transaction failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, [connection, publicKey, recipientAddress, sendAmount, getBalance, sendTransaction]);

  // Auto-fetch balance when wallet connects
  useEffect(() => {
    if (connected && publicKey) {
      getBalance();
    }
  }, [connected, publicKey, getBalance]);

  const network = WalletAdapterNetwork.Devnet;
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);
  
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4">
            <div className="max-w-4xl mx-auto">
              {/* Header */}
              <div className="text-center mb-8">
                <div className="flex items-center justify-center gap-3 mb-4">
                  <Globe className="w-8 h-8 text-purple-400" />
                  <h1 className="text-4xl font-bold text-white">Solana Web3 Demo</h1>
                  <Zap className="w-8 h-8 text-yellow-400" />
                </div>
                <p className="text-gray-300 text-lg">
                  Interact with Solana <span className="font-bold text-green-400">devnet</span> - Connect wallet, check balance, and send transactions
                </p>
              </div>

              {/* Connection Status */}
              <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 mb-6 border border-white/20">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    <Wallet className="w-5 h-5" />
                    Wallet Connection
                  </h2>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    connected 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                  }`}>
                    {connected ? 'Connected' : 'Disconnected'}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <WalletMultiButton className="w-full !bg-gradient-to-r !from-purple-500 !to-blue-500 hover:!from-purple-600 hover:!to-blue-600" />
                  {connected && publicKey && (
                    <div className="bg-black/20 rounded-lg p-4">
                      <p className="text-gray-300 text-sm mb-1">Connected Address:</p>
                      <p className="text-white font-mono text-sm break-all">
                        {publicKey.toString()}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Balance Section */}
              {connected && (
                <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 mb-6 border border-white/20">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-white">Account Balance</h2>
                    <button
                      onClick={getBalance}
                      disabled={loading}
                      className="flex items-center gap-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 text-blue-400 font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>
                  
                  <div className="bg-black/20 rounded-lg p-6 text-center">
                    <div className="text-3xl font-bold text-white mb-2">
                      {balance !== null ? `${balance.toFixed(4)} SOL` : '0.0000 SOL'}
                    </div>
                    <p className="text-gray-400">Solana Devnet Balance</p>
                  </div>
                  
                  <button
                    onClick={requestAirdrop}
                    disabled={loading}
                    className="w-full mt-4 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-all duration-200"
                  >
                    {loading ? 'Requesting...' : 'Request Airdrop (1 SOL)'}
                  </button>
                </div>
              )}

              {/* Send Transaction Section */}
              {connected && (
                <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 mb-6 border border-white/20">
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                    <Send className="w-5 h-5" />
                    Send Transaction
                  </h2>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-gray-300 text-sm font-medium mb-2">
                        Recipient Address
                      </label>
                      <input
                        type="text"
                        value={recipientAddress}
                        onChange={(e) => setRecipientAddress(e.target.value)}
                        placeholder="Enter Solana address..."
                        className="w-full bg-black/20 border border-gray-500/30 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-gray-300 text-sm font-medium mb-2">
                        Amount (SOL)
                      </label>
                      <input
                        type="number"
                        step="0.0001"
                        value={sendAmount}
                        onChange={(e) => setSendAmount(e.target.value)}
                        placeholder="0.0000"
                        className="w-full bg-black/20 border border-gray-500/30 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    
                    <button
                      onClick={handleSend}
                      disabled={loading || !recipientAddress || !sendAmount}
                      className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-all duration-200"
                    >
                      {loading ? 'Sending...' : 'Send Transaction'}
                    </button>
                  </div>
                </div>
              )}

              {/* Status Messages */}
              {status && (
                <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20 mb-6">
                  <div className="flex items-start gap-3">
                    {status.includes('successful') || status.includes('sent') ? (
                      <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                    ) : status.includes('failed') || status.includes('Failed') ? (
                      <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <RefreshCw className="w-5 h-5 text-blue-400 animate-spin flex-shrink-0 mt-0.5" />
                    )}
                    <p className="text-gray-300 text-sm break-all">{status}</p>
                  </div>
                </div>
              )}

              {/* Info Section */}
              <div className="mt-8 bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-3">About This Demo</h3>
                <div className="text-gray-300 text-sm space-y-2">
                  <p>• This demo interacts with Solana <span className="font-bold text-green-400">devnet</span></p>
                  <p>• Uses @solana/web3.js and wallet adapter for real functionality</p>
                  <p>• Connect a real Solana wallet like Phantom or Solflare</p>
                  <p>• Request devnet SOL from faucets for development</p>
                  <p>• Always test on devnet before deploying to mainnet</p>
                </div>
              </div>
            </div>
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}