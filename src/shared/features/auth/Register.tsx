import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, CheckCircle } from 'lucide-react';
import { supabase } from '@/shared/services/supabase';

export function RegisterPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', confirm_password: '' });
    const [showPw, setShowPw] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [lastAttemptTime, setLastAttemptTime] = useState(0);
    
    // Prevent rapid registration attempts
    const REGISTRATION_COOLDOWN = 5000; // 5 seconds

    const passwordChecks = [
        { label: '8+ characters', ok: form.password.length >= 8 },
        { label: 'Uppercase letter', ok: /[A-Z]/.test(form.password) },
        { label: 'Lowercase letter', ok: /[a-z]/.test(form.password) },
        { label: 'Number', ok: /\d/.test(form.password) },
        { label: 'Special character', ok: /[@$!%*?&#]/.test(form.password) },
    ];

    const validate = () => {
        const e: Record<string, string> = {};
        if (!form.full_name.trim() || form.full_name.length < 2) e.full_name = 'Name must be at least 2 characters';
        if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Valid email is required';
        if (!form.phone || !/^[\d\s\-+()]{7,20}$/.test(form.phone)) e.phone = 'Valid phone number required';
        if (!passwordChecks.every(c => c.ok)) e.password = 'Password does not meet all requirements';
        if (form.password !== form.confirm_password) e.confirm_password = 'Passwords do not match';
        return e;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const errs = validate();
        setErrors(errs);
        if (Object.keys(errs).length > 0) return;

        // Check cooldown period to prevent rapid attempts
        const now = Date.now();
        if (now - lastAttemptTime < REGISTRATION_COOLDOWN) {
            const remainingTime = Math.ceil((REGISTRATION_COOLDOWN - (now - lastAttemptTime)) / 1000);
            setErrors({ 
                email: `Please wait ${remainingTime} seconds before trying again.` 
            });
            return;
        }

        setLastAttemptTime(now);
        setLoading(true);

        try {
            // Sign up with Supabase
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: form.email.toLowerCase().trim(),
                password: form.password,
                options: {
                    data: {
                        full_name: form.full_name.trim(),
                        phone: form.phone.trim(),
                    }
                }
            });
            
            if (authError) throw authError;
            if (!authData.user) throw new Error('Failed to create account');
            
            // Create user profile in PostgreSQL
            const { error: insertError } = await supabase
                .from('users')
                .insert({
                    id: authData.user.id,
                    full_name: form.full_name.trim(),
                    email: form.email.toLowerCase().trim(),
                    phone: form.phone.trim(),
                    role: 'applicant',
                    is_active: true,
                    created_at: new Date().toISOString(),
                    failed_login_attempts: 0,
                    email_verified: true, // Auto-verify email for now
                });
            
            if (insertError) throw insertError;
            
            setLoading(false);
            setSuccess(true);
        } catch (error: any) {
            setLoading(false);
            
            // Handle specific Supabase rate limit errors
            if (error.code === 'over_email_send_rate_limit') {
                setErrors({ 
                    email: 'Email rate limit exceeded. Please wait 1 hour before trying again, or contact support to upgrade your plan.' 
                });
            } else if (error.code === 'over_request_rate_limit') {
                setErrors({ 
                    email: 'Too many requests. Please wait a few minutes before trying again.' 
                });
            } else if (error.message?.includes('rate limit') || error.message?.includes('too many')) {
                setErrors({ 
                    email: error.message || 'Rate limit exceeded. Please wait before trying again.' 
                });
            } else {
                setErrors({ email: error.message || 'Failed to create account.' });
            }
        }
    };

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center p-8">
                <div className="bg-white/90 border border-surface-200 rounded-2xl shadow-[0_24px_60px_rgba(15,23,42,0.06)] max-w-md w-full text-center animate-fade-in p-8">
                    <div className="w-16 h-16 rounded-full bg-vibrant-emerald/10 border border-vibrant-emerald/20 flex items-center justify-center mx-auto mb-6">
                        <CheckCircle size={32} className="text-vibrant-emerald" />
                    </div>
                    <h2 className="text-2xl font-black text-surface-900 mb-2">Account Created</h2>
                    <p className="text-surface-600 mb-6">Your account is ready. You can now sign in with your credentials.</p>
                    <Link to="/login" className="premium-btn w-full py-3 rounded-xl text-center inline-block">
                        Go to Login
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-6">
            <div className="w-full max-w-lg animate-fade-in">
                <div className="flex items-center gap-3 mb-8">
                    <div className="w-10 h-10 brand-gradient rounded-xl flex items-center justify-center shadow-sm">
                        <UserPlus size={20} className="text-white" />
                    </div>
                    <div>
                        <p className="font-black text-surface-900">RecruitMS</p>
                        <p className="text-xs text-surface-500">Create your applicant account</p>
                    </div>
                </div>

                <div className="bg-white/90 border border-surface-200 rounded-2xl shadow-[0_24px_60px_rgba(15,23,42,0.06)] p-8">
                    <h2 className="text-xl font-black text-surface-900 mb-6">Register as Applicant</h2>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 gap-4">
                            <Field label="Full Name" error={errors.full_name}>
                                <input
                                    type="text"
                                    value={form.full_name}
                                    onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                                    className="w-full bg-white border border-surface-300 rounded-sm px-3 py-2 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-500 outline-none"
                                    placeholder="Maria Santos"
                                />
                            </Field>

                            <Field label="Email Address" error={errors.email}>
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                                    className="w-full bg-white border border-surface-300 rounded-sm px-3 py-2 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-500 outline-none"
                                    placeholder="your@email.com"
                                />
                            </Field>

                            <Field label="Contact Number" error={errors.phone}>
                                <input
                                    type="tel"
                                    value={form.phone}
                                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                                    className="w-full bg-white border border-surface-300 rounded-sm px-3 py-2 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-500 outline-none"
                                    placeholder="+1-555-0000"
                                />
                            </Field>

                            <Field label="Password" error={errors.password}>
                                <div className="relative">
                                    <input
                                        type={showPw ? 'text' : 'password'}
                                        value={form.password}
                                        onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                                        className="w-full bg-white border border-surface-300 rounded-sm px-3 py-2 pr-10 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-500 outline-none"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPw(!showPw)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700"
                                    >
                                        {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                                {form.password && (
                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        {passwordChecks.map(({ label, ok }) => (
                                            <div
                                                key={label}
                                                className={`flex items-center gap-2 text-xs ${ok ? 'text-vibrant-emerald' : 'text-surface-500'}`}
                                            >
                                                <div
                                                    className={`w-2 h-2 rounded-full ${ok ? 'bg-vibrant-emerald' : 'bg-surface-300'}`}
                                                />
                                                {label}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </Field>

                            <Field label="Confirm Password" error={errors.confirm_password}>
                                <input
                                    type="password"
                                    value={form.confirm_password}
                                    onChange={e => setForm(f => ({ ...f, confirm_password: e.target.value }))}
                                    className="w-full bg-white border border-surface-300 rounded-sm px-3 py-2 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-500 outline-none"
                                    placeholder="••••••••"
                                />
                            </Field>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="premium-btn w-full py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                        >
                            {loading
                                ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                : <>
                                    <UserPlus size={18} />
                                    Create Account
                                </>
                            }
                        </button>
                    </form>

                    <p className="text-center text-sm text-surface-500 mt-6">
                        Already have an account?{' '}
                        <Link to="/login" className="text-primary-600 hover:text-primary-700 font-bold">Sign in here</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
    return (
        <div>
            <label className="block text-[12px] font-bold text-surface-600 uppercase tracking-[0.18em] mb-2">
                {label}
            </label>
            {children}
            {error && <p className="text-xs text-brand-red mt-1">{error}</p>}
        </div>
    );
}
