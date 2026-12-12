import React, { useState, useEffect } from 'react';
import {
  Layers,
  ShieldCheck,
  Zap,
  Wallet,
  ArrowRight,
  ArrowUpRight,
  Search,
  Globe,
  Lock,
  Activity,
  ExternalLink,
  LogIn,
  UserPlus,
  LayoutDashboard,
  Sparkles,
  Copy,
  Check,
  Shield
} from 'lucide-react';
import { checkAddress, getNetworkInfo } from '../services/api';

export default function LandingPage({
  currentUser,
  onOpenAuth,
  onOpenAdminLogin,
  onEnterPortal
}) {
  const [networkInfo, setNetworkInfo] = useState(null);
  const [lookupAddr, setLookupAddr] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [copiedContract, setCopiedContract] = useState(false);

  useEffect(() => {
    getNetworkInfo()
      .then((res) => {
        if (res?.networkDetails) {
          setNetworkInfo({
            key: res.currentNetwork,
            ...res.networkDetails
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleLookup = async (e, overrideAddr = null) => {
    if (e) e.preventDefault();
    const target = (overrideAddr || lookupAddr).trim();
    if (!target) return;
    if (overrideAddr) setLookupAddr(overrideAddr);

    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);

    try {
      const res = await checkAddress(target);
      setLookupResult(res);
    } catch (err) {
      setLookupError(err.response?.data?.message || err.message || 'Unable to inspect TRON address');
    } finally {
      setLookupLoading(false);
    }
  };

  const copyContract = () => {
    const addr = networkInfo?.usdtContract || 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj';
    navigator.clipboard.writeText(addr);
    setCopiedContract(true);
    setTimeout(() => setCopiedContract(false), 2000);
  };

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 font-sans selection:bg-red-500 selection:text-white">
      {/* Top Website Navbar */}
      <header className="sticky top-0 z-40 border-b border-gray-800/80 bg-[#0B0F19]/85 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center shadow-lg shadow-red-600/25">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-white">TRONVault</span>
                <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
                  TRC-20 USDT
                </span>
              </div>
              <p className="text-[11px] text-gray-400 hidden sm:block">Decentralized Custody & Settlement Gateway</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-gray-300">
            <button onClick={() => scrollTo('features')} className="hover:text-white transition-colors">
              Features
            </button>
            <button onClick={() => scrollTo('explorer')} className="hover:text-white transition-colors">
              Live Checker
            </button>
            <button onClick={() => scrollTo('how-it-works')} className="hover:text-white transition-colors">
              How It Works
            </button>
            <button onClick={() => scrollTo('security')} className="hover:text-white transition-colors">
              Security
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            {currentUser ? (
              <button
                onClick={onEnterPortal}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-semibold shadow-lg shadow-red-600/25 transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>
                  {currentUser.role === 'admin' ? 'Admin Suite' : 'My Dashboard'}
                </span>
              </button>
            ) : (
              <>
                <button
                  onClick={onOpenAdminLogin}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-500/25 bg-red-500/5 hover:bg-red-500/15 text-red-400 text-xs font-semibold transition-all"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
                <button
                  onClick={() => onOpenAuth('login')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-800 bg-gray-900/70 hover:bg-gray-800 text-gray-200 text-xs font-semibold transition-all"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-semibold shadow-lg shadow-red-600/25 transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register Free</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-28 left-1/4 w-96 h-96 bg-red-600/15 rounded-full blur-3xl" />
          <div className="absolute top-24 right-1/4 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-900/80 border border-gray-800 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 font-semibold">Live on {networkInfo?.name || 'TRON Nile Testnet'}</span>
              <span className="text-gray-600">&bull;</span>
              <span className="text-gray-400 font-mono">TRC-20 Standard</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Next-Gen{' '}
              <span className="bg-gradient-to-r from-red-500 via-rose-400 to-amber-400 bg-clip-text text-transparent">
                TRON TRC-20 USDT
              </span>{' '}
              Wallet &amp; Payment Suite
            </h1>

            <p className="text-base sm:text-lg text-gray-400 max-w-2xl leading-relaxed">
              Create your personal TRC-20 USDT account in seconds, receive an instant TRON wallet address,
              connect TronLink for non-custodial transfers, or test deposits and withdrawals in our zero-gas simulator.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {currentUser ? (
                <button
                  onClick={onEnterPortal}
                  className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-sm font-bold shadow-xl shadow-red-600/25 transition-all"
                >
                  <span>Open {currentUser.role === 'admin' ? 'Admin Dashboard' : 'User Wallet Portal'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    onClick={() => onOpenAuth('register')}
                    className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-sm font-bold shadow-xl shadow-red-600/25 transition-all"
                  >
                    <span>Create Account &amp; Get Wallet</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onOpenAuth('login')}
                    className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 text-sm font-semibold transition-all"
                  >
                    <span>Sign In (User / Admin)</span>
                  </button>
                </>
              )}

              <button
                onClick={() => scrollTo('explorer')}
                className="flex items-center gap-1.5 px-4 py-3.5 rounded-xl text-gray-300 hover:text-white text-sm font-medium transition-colors"
              >
                <Search className="w-4 h-4 text-red-400" />
                <span>Check Any TRON Address</span>
              </button>
            </div>

            {/* Trust stats */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gray-800/80 max-w-xl">
              <div>
                <div className="text-2xl font-bold text-white">~3 sec</div>
                <div className="text-xs text-gray-500 mt-0.5">TRON Block Finality</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-400">6 Decimals</div>
                <div className="text-xs text-gray-500 mt-0.5">TRC-20 Precision</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">100%</div>
                <div className="text-xs text-gray-500 mt-0.5">TronWeb &amp; TronLink</div>
              </div>
            </div>
          </div>

          {/* Right Live Terminal Card */}
          <div className="lg:col-span-5">
            <div className="p-6 rounded-3xl bg-gray-900/75 border border-gray-800 shadow-2xl relative">
              <div className="flex items-center justify-between pb-4 border-b border-gray-800">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <span className="text-[11px] font-mono text-gray-400">TRC-20 Gateway Live Status</span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="p-4 rounded-2xl bg-gray-950/90 border border-gray-800/80">
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                    <span>Active Network</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Operational
                    </span>
                  </div>
                  <div className="text-lg font-bold text-white">{networkInfo?.name || 'Nile Testnet'}</div>
                  <div className="text-[11px] font-mono text-gray-500 mt-1 truncate">
                    RPC: {networkInfo?.fullHost || 'https://nile.trongrid.io'}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gray-950/90 border border-gray-800/80">
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                    <span>USDT Smart Contract</span>
                    <button
                      onClick={copyContract}
                      className="text-gray-400 hover:text-white flex items-center gap-1 text-[11px]"
                    >
                      {copiedContract ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-xs text-emerald-400 break-all">
                    {networkInfo?.usdtContract || 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-red-600/10 to-rose-600/5 border border-red-500/20">
                    <div className="text-[11px] text-gray-400">For Users</div>
                    <div className="text-sm font-bold text-white mt-0.5">Personal Wallet</div>
                    <div className="text-[11px] text-red-300/80 mt-1">Register &amp; send USDT</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-600/10 to-emerald-600/5 border border-cyan-500/20">
                    <div className="text-[11px] text-gray-400">For Operators</div>
                    <div className="text-sm font-bold text-white mt-0.5">Admin Suite</div>
                    <div className="text-[11px] text-cyan-300/80 mt-1">Audit users &amp; liquidity</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live On-Chain Address Checker */}
      <section id="explorer" className="py-16 border-y border-gray-800/80 bg-gray-900/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Real-Time TronGrid Query</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Live TRON Address &amp; USDT Checker</h2>
            <p className="text-sm text-gray-400 mt-2">
              Verify any TRON base58 wallet address (`T...`) directly on the blockchain without signing in.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-gray-900/70 border border-gray-800 shadow-xl">
            <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-4 top-3.5" />
                <input
                  type="text"
                  placeholder="Enter TRON address (e.g. TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj)"
                  value={lookupAddr}
                  onChange={(e) => setLookupAddr(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-11 pr-4 py-3 text-xs sm:text-sm font-mono text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-bold transition-all disabled:opacity-50 shrink-0"
              >
                {lookupLoading ? 'Checking Chain...' : 'Inspect Balance'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px] text-gray-400">
              <span>Try sample:</span>
              <button
                type="button"
                onClick={() => handleLookup(null, 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj')}
                className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 font-mono text-gray-300 transition-colors"
              >
                Nile USDT Contract
              </button>
              <button
                type="button"
                onClick={() => handleLookup(null, 'TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6')}
                className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 font-mono text-gray-300 transition-colors"
              >
                Mainnet USDT Contract
              </button>
            </div>

            {lookupError && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <div className="mt-5 p-5 rounded-2xl bg-gray-950/90 border border-emerald-500/25 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <div className="text-[11px] text-gray-500 uppercase font-semibold">TRC-20 USDT Balance</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1">
                    ${Number(lookupResult.balanceUSDT || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-gray-500 uppercase font-semibold">Native TRX Balance</div>
                  <div className="text-2xl font-bold text-white mt-1">
                    {Number(lookupResult.balanceTRX || 0).toFixed(4)} <span className="text-xs text-red-400">TRX</span>
                  </div>
                </div>
                <div className="flex flex-col sm:items-end justify-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Valid on {lookupResult.network}
                  </span>
                  <a
                    href={lookupResult.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-400 hover:text-red-300"
                  >
                    <span>View on TronScan</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl font-bold text-white">Built for Users, Teams &amp; Exchange Operators</h2>
            <p className="text-sm text-gray-400 mt-2">
              Everything you need for TRON TRC-20 USDT onboarding, wallet custody, live transfers, and audit monitoring.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: UserPlus,
                color: 'text-red-400 bg-red-500/10 border-red-500/20',
                title: 'Instant Account & Wallet Setup',
                desc: 'Every user who registers automatically receives a unique cryptographic TRON TRC-20 deposit address with private key backup.'
              },
              {
                icon: Wallet,
                color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
                title: 'TronLink Web3 Integration',
                desc: 'Connect Chrome TronLink extension to sign non-custodial TRC-20 USDT transfers directly from your browser.'
              },
              {
                icon: Zap,
                color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
                title: 'Zero-Gas Testnet Simulator',
                desc: 'Test deposits, withdrawals, faucet grants, and batch stress runs with realistic 64-char TxHashes without spending real TRX.'
              },
              {
                icon: Activity,
                color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
                title: 'Real-Time Audit Ledger',
                desc: 'Filter and inspect every deposit, withdrawal, and internal transfer with block numbers, fees, and direct TronScan links.'
              },
              {
                icon: Globe,
                color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
                title: 'Multi-Network Support',
                desc: 'Switch seamlessly between Nile Testnet, Shasta Testnet, and TRON Mainnet with matching USDT contract addresses.'
              },
              {
                icon: ShieldCheck,
                color: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
                title: 'Role-Based User & Admin Portals',
                desc: 'Users manage their own wallets and transactions securely, while Admins oversee platform liquidity and registered accounts.'
              }
            ].map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-all"
                >
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${feat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">{feat.title}</h3>
                  <p className="text-xs text-gray-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 border-t border-gray-800/80 bg-gray-900/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-white">Get Started in 3 Simple Steps</h2>
            <p className="text-sm text-gray-400 mt-2">
              From registration to your first TRC-20 USDT transaction in under a minute.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Register Your Account',
                desc: 'Sign up with your name and email. Our backend immediately generates a dedicated TRON TRC-20 wallet keypair for you.'
              },
              {
                step: '02',
                title: 'Fund via Faucet or TronLink',
                desc: 'Claim testnet USDT & TRX from the simulator faucet, import your existing TRON address, or connect TronLink.'
              },
              {
                step: '03',
                title: 'Send & Audit On-Chain',
                desc: 'Execute TRC-20 transfers, monitor live balances via TronGrid RPC, and verify every transaction on TronScan.'
              }
            ].map((item) => (
              <div key={item.step} className="p-6 rounded-2xl bg-gray-900/70 border border-gray-800 relative">
                <div className="text-4xl font-black text-red-500/20 font-mono mb-3">{item.step}</div>
                <h3 className="text-base font-bold text-white mb-2">{item.title}</h3>
                <p className="text-xs text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Blockchain Infrastructure & Third-Party Ecosystem */}
      <section className="py-16 border-t border-gray-800/80 bg-gray-900/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-white">Powered by Official TRON Infrastructure</h2>
              <p className="text-xs text-gray-400 mt-1">
                Real-time blockchain connectivity via TronGrid REST &amp; RPC nodes, TronLink browser signing, and TronWeb SDK.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <a
                href="https://www.trongrid.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                <span>trongrid.io</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://www.tronlink.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold"
              >
                <span>tronlink.org</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              {
                name: 'TronGrid API',
                badge: 'Required',
                desc: 'High-availability TRON FullNode RPC & /v1/accounts TRC-20 history API with TRON-PRO-API-KEY credit scaling.'
              },
              {
                name: 'TronLink Wallet',
                badge: 'Required',
                desc: 'TIP-1102 Chrome extension integration (eth_requestAccounts & window.tron.tronWeb) for user-signed transfers.'
              },
              {
                name: 'TronWeb SDK v6',
                badge: 'Required',
                desc: 'Server & client smart contract execution, keypair generation, base58 validation, and energy fee handling.'
              },
              {
                name: 'TronScan & Cloud',
                badge: 'Live Audit',
                desc: 'On-chain TXID verification links, MongoDB Atlas persistence, and serverless Vercel global deployment.'
              }
            ].map((item) => (
              <div key={item.name} className="p-5 rounded-2xl bg-gray-900/70 border border-gray-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">{item.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    {item.badge}
                  </span>
                </div>
                <p className="text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security & Architecture */}
      <section id="security" className="py-16 border-t border-gray-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-gray-900 via-gray-900 to-red-950/35 border border-gray-800 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <Lock className="w-4 h-4" />
                <span>Cryptographic Security &amp; Role Isolation</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Ready to launch your TRON TRC-20 Wallet?
              </h2>
              <p className="text-sm text-gray-400">
                Passwords are salted &amp; hashed with `scrypt`, sessions use HMAC-SHA256 tokens, and user wallets remain strictly scoped to their owners.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {currentUser ? (
                <button
                  onClick={onEnterPortal}
                  className="px-6 py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow-lg shadow-red-600/25 transition-all flex items-center gap-2"
                >
                  <span>Go to Portal</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    onClick={() => onOpenAuth('register')}
                    className="px-6 py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow-lg shadow-red-600/25 transition-all flex items-center gap-2"
                  >
                    <span>Create Free Account</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onOpenAuth('login')}
                    className="px-5 py-3.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-sm font-semibold border border-gray-700 transition-all"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800/80 py-8 text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-red-500" />
            <span className="font-semibold text-gray-300">TRONVault TRC-20 Suite</span>
            <span>&bull; Built with React, Express, MongoDB &amp; TronWeb</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href={networkInfo?.explorer || 'https://nile.tronscan.org'}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              TronScan Explorer
            </a>
            <button onClick={onOpenAdminLogin} className="hover:text-red-400 transition-colors">
              Admin Login
            </button>
            <button onClick={() => onOpenAuth('register')} className="hover:text-white transition-colors">
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
