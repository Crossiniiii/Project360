import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, AlertTriangle, User as UserIcon, Lock as LockIcon } from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { DEMO_CREDENTIALS } from '@/shared/services/mockData';

export function LoginPage() {
    const navigate = useNavigate();
    const { login, loading } = useAuthStore();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
    const [_lockedMinutes, setLockedMinutes] = useState<number | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setRemainingAttempts(null);

        if (!email || !password) {
            setError('Please enter your email and password.');
            return;
        }

        const result = await login(email.trim(), password);

        if (result.success) {
            const user = useAuthStore.getState().user!;
            const roleHome: Record<string, string> = {
                applicant: '/applicant/dashboard',
                recruiter: '/recruiter/dashboard',
                admin: '/admin/dashboard',
            };
            navigate(roleHome[user.role] || '/');
        } else {
            setError(result.message);
            if (result.remainingAttempts !== undefined) setRemainingAttempts(result.remainingAttempts);
            if (result.lockedMinutes !== undefined) setLockedMinutes(result.lockedMinutes);
        }
    };

    const fillDemo = (email: string, pw: string) => { setEmail(email); setPassword(pw); setError(''); setRemainingAttempts(null); setLockedMinutes(null); };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden bg-surface-50">
            {/* Blurred Background Image with Grain */}
            <div
                className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat scale-105"
                style={{
                    backgroundImage: 'url(/team-background.jpg)',
                    filter: 'blur(8px)'
                }}
            />
            {/* Dark contrast overlay */}
            <div className="absolute inset-0 z-0 bg-surface-50/40" />
            <div className="absolute inset-0 z-0 bg-black/5" />

            {/* Login Card Container - Sharp & Minimal */}
            <div className="relative z-10 w-full max-w-[380px] flex flex-col items-center">

                {/* Main Card */}
                <div className="bg-surface-50/95 border border-surface-200 px-8 py-10 shadow-xl rounded-sm w-full">

                    {/* Brand Header Inside Card */}
                    <div className="flex flex-col items-center mb-12 w-full">
                        <div className="mb-4">
                            <img src="/contactpoint-logo.png" alt="Logo" className="w-20 h-20 object-contain" />
                        </div>
                        <div className="text-center">
                            <h1 className="text-xl font-black text-brand-red tracking-[0.2em] leading-none uppercase italic">RECRUITMENT360</h1>
                            <p className="text-[10px] text-surface-400 font-bold tracking-[0.3em] uppercase mt-1 italic">Enterprise Portal</p>
                        </div>
                    </div>

                    <div className="mb-8 text-center">
                        <h2 className="text-2xl font-black text-surface-900 tracking-tighter leading-none uppercase italic">Welcome back</h2>
                        <p className="text-xs text-surface-500 mt-2 font-medium italic">Use your organization account to continue.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Email Input */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-surface-900 uppercase tracking-widest pl-0.5 italic">Account</label>
                            <div className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 transition-colors">
                                    <UserIcon size={16} />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    autoComplete="email"
                                    className="w-full pl-11 pr-4 py-3 bg-white border border-surface-200 hover:border-surface-400 text-sm text-surface-900 placeholder-surface-300 focus:outline-none focus:border-surface-900 rounded-sm transition-all font-medium italic"
                                    placeholder="email@example.com"
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between pl-0.5">
                                <label className="text-[10px] font-black text-surface-900 uppercase tracking-widest italic">Password</label>
                                <Link to="#" className="text-[9px] font-black text-surface-400 hover:text-surface-900 uppercase tracking-widest transition-colors mb-0.5">Forgot?</Link>
                            </div>
                            <div className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 transition-colors">
                                    <LockIcon size={16} />
                                </div>
                                <input
                                    type={showPw ? 'text' : 'password'}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    className="w-full pl-11 pr-11 py-3 bg-white border border-surface-200 hover:border-surface-400 text-sm text-surface-900 placeholder-surface-300 focus:outline-none focus:border-surface-900 rounded-sm transition-all font-medium italic"
                                    placeholder="••••••••"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPw(!showPw)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-900 transition-colors"
                                >
                                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {/* Error Alert */}
                        {error && (
                            <div className="flex items-start gap-2 p-3 bg-vibrant-pink/5 border border-vibrant-pink/20 rounded-sm text-vibrant-pink text-[10px] font-black uppercase tracking-widest animate-fade-in shadow-sm italic">
                                <AlertTriangle size={14} className="shrink-0" />
                                <div>
                                    <p>{error}</p>
                                    {remainingAttempts !== null && (
                                        <p className="opacity-80 mt-1 capitalize normal-case text-[11px] font-bold">{remainingAttempts} attempts remaining.</p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-surface-900 hover:bg-black text-white rounded-sm shadow-md hover:shadow-lg transition-all text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50 italic"
                            >
                                {loading ? (
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        Initiate Access
                                        <LogIn size={14} className="ml-1" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>

                    {/* Quick Access / Demo */}
                    <div className="mt-8 pt-8 border-t border-surface-100">
                        <p className="text-[9px] text-surface-400 text-center uppercase tracking-[0.2em] mb-4 font-black italic">Quick Demo Select</p>
                        <div className="grid grid-cols-2 gap-2">
                            {DEMO_CREDENTIALS.map(({ role, email: dEmail, password: dPw }) => (
                                <button
                                    key={role}
                                    onClick={() => fillDemo(dEmail, dPw)}
                                    className="px-3 py-2.5 bg-white border border-surface-100 hover:border-surface-900 rounded-sm text-center text-[9px] text-surface-500 hover:text-surface-900 transition-all font-black uppercase tracking-widest flex items-center justify-center whitespace-nowrap italic"
                                >
                                    {role.replace('_', ' ')}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer Links */}
                <div className="mt-6 flex flex-col items-center gap-3">
                    <p className="text-xs text-surface-500 font-medium italic">
                        New Organization? {' '}
                        <Link to="/register" className="text-surface-900 hover:underline ml-1 font-black transition-colors">
                            Create account
                        </Link>
                    </p>
                    <Link to="/queue-display" className="text-[10px] text-surface-400 hover:text-surface-900 transition-colors uppercase tracking-[0.2em] font-black italic">
                        Public Queue Access →
                    </Link>
                </div>
            </div>
        </div>
    );
}

