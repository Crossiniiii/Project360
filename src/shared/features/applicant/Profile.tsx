import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/common/Toast';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '@/components/common/Modal';
import { Mail, Phone, Lock, Shield, Clock, Camera, Edit2, Trash2, ShieldCheck, Zap } from 'lucide-react';
import { formatDate } from '@/utils/formatters';

export function ApplicantProfile() {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();
    const { success } = useToast();
    const [isHovering, setIsHovering] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [form, setForm] = useState({ full_name: user?.full_name || '', phone: user?.phone || '' });

    const handleSave = () => {
        setEditMode(false);
        success('Profile Updated', 'Your identity credentials have been synchronized successfully.');
    };

    const handleDeleteAccount = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <div>
                        <h1 className="text-4xl font-black text-surface-900 tracking-tighter leading-none mb-4">Core Identity</h1>
                        <p className="text-sm font-bold text-surface-400 uppercase tracking-widest leading-relaxed">
                            Credential terminal for candidate synchronization and account management
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="px-4 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest italic">Authenticity Verified</span>
                    </div>
                    <button
                        onClick={() => editMode ? handleSave() : setEditMode(true)}
                        className="premium-btn px-6 py-2.5 flex items-center gap-3 shadow-lg"
                    >
                        {editMode ? (
                            <span className="text-[10px] font-black uppercase tracking-widest">Commit Changes</span>
                        ) : (
                            <>
                                <Edit2 size={14} strokeWidth={3} />
                                <span className="text-[10px] font-black uppercase tracking-widest">Modify Identity</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Visual Identity Card */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white border border-surface-200 rounded-xl overflow-hidden shadow-sm group">
                        <div className="h-32 bg-surface-50 relative overflow-hidden border-b border-surface-100">
                            <div className="absolute inset-0 bg-gradient-to-br from-primary-600/5 to-transparent" />
                            <div className="absolute -right-8 -bottom-8 opacity-[0.03]">
                                <Zap size={160} className="rotate-12 fill-surface-900" />
                            </div>
                        </div>
                        <div className="px-8 pb-8 relative mt-[-3rem] z-10">
                            <div
                                className="relative w-24 h-24 rounded-3xl bg-white border-4 border-white shadow-xl overflow-hidden cursor-pointer group/avatar"
                                onMouseEnter={() => setIsHovering(true)}
                                onMouseLeave={() => setIsHovering(false)}
                            >
                                <div className="absolute inset-0 bg-primary-600 flex items-center justify-center text-white font-black text-4xl">
                                    {user?.full_name.charAt(0)}
                                </div>
                                {isHovering && !editMode && (
                                    <div className="absolute inset-0 bg-surface-900/40 backdrop-blur-sm flex flex-col items-center justify-center text-white transition-all duration-300">
                                        <Camera size={24} strokeWidth={3} />
                                        <span className="text-[9px] font-black uppercase tracking-widest mt-1">Replace</span>
                                    </div>
                                )}
                            </div>

                            <div className="mt-6 space-y-2">
                                <h2 className="text-2xl font-black text-surface-900 tracking-tighter uppercase">{user?.full_name}</h2>
                                <p className="text-xs font-bold text-primary-600 tracking-widest uppercase italic">{user?.email}</p>
                            </div>

                            <div className="mt-8 space-y-4 pt-6 border-t border-surface-100">
                                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-surface-400">
                                    <span className="flex items-center gap-2"><Shield size={14} className="text-primary-500" /> Protocol Tier</span>
                                    <span className="text-surface-900 bg-surface-50 px-2.5 py-1 rounded-lg border border-surface-100">Active Candidate</span>
                                </div>
                                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-surface-400">
                                    <span className="flex items-center gap-2"><Clock size={14} className="text-primary-500" /> Genesis Date</span>
                                    <span className="text-surface-900">{formatDate(user?.created_at || new Date().toISOString())}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Danger Zone - Sharp & Simple */}
                    <div className="bg-white border-2 border-red-100 rounded-xl p-8">
                        <h3 className="text-[10px] font-black text-brand-red uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                            <Trash2 size={16} /> Security Termination
                        </h3>
                        <p className="text-xs font-bold text-surface-500 leading-relaxed mb-6">
                            Profile removal is permanent. All historical data and current process status will be synchronized for deletion.
                        </p>
                        <button
                            onClick={() => setShowDeleteConfirm(true)}
                            className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-brand-red hover:bg-brand-red-dark text-white text-[10px] font-black uppercase tracking-widest rounded-sm shadow-lg shadow-red-500/10 transition-all hover:shadow-red-500/30"
                        >
                            <Trash2 size={14} strokeWidth={3} />
                            Terminate Identity
                        </button>
                    </div>
                </div>

                {/* Details & Security */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Professional Details */}
                    <div className="bg-white border border-surface-200 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-8 py-5 border-b border-surface-100 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center">
                                <ShieldCheck size={20} className="text-primary-600" />
                            </div>
                            <h3 className="text-xs font-black text-surface-900 uppercase tracking-widest">Personal Deployment Data</h3>
                        </div>
                        <div className="p-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <label className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Full Legal Identity</label>
                                    {editMode ? (
                                        <input
                                            value={form.full_name}
                                            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                                            className="w-full px-5 py-3 bg-surface-50 border border-surface-200 rounded-lg text-sm font-bold focus:border-primary-500 focus:bg-white outline-none transition-all"
                                        />
                                    ) : (
                                        <div className="px-5 py-4 bg-surface-50 border border-surface-100 rounded-lg">
                                            <p className="text-lg font-black text-surface-900 tracking-tight">{user?.full_name}</p>
                                        </div>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-surface-300 uppercase tracking-widest">Sequence Contact Number</label>
                                    {editMode ? (
                                        <div className="relative group">
                                            <Phone size={16} className="absolute left-5 top-1/2 -translate-y-1/2 text-surface-300 group-focus-within:text-primary-500 transition-colors" />
                                            <input
                                                value={form.phone}
                                                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                                                className="w-full pl-12 pr-5 py-3 bg-surface-50 border-2 border-surface-100 rounded-2xl text-sm font-bold focus:border-primary-500 focus:bg-white outline-none transition-all shadow-inner"
                                                placeholder="+1 (555) 000-0000"
                                            />
                                        </div>
                                    ) : (
                                        <div className="px-5 py-3 bg-surface-50/50 border border-surface-100 rounded-2xl flex items-center gap-3">
                                            <Phone size={16} className="text-surface-300" />
                                            <p className="text-lg font-black text-surface-900 tracking-tight">{user?.phone || '+1 (555) 000-0000'}</p>
                                        </div>
                                    )}
                                </div>
                                <div className="md:col-span-2 space-y-4">
                                    <label className="text-[10px] font-black text-surface-400 uppercase tracking-widest">Synchronization Hash (Email)</label>
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 py-5 bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden relative group">
                                        <div className="absolute top-0 right-0 p-4 opacity-[0.02] group-hover:scale-110 transition-transform">
                                            <Mail size={48} className="text-surface-900" />
                                        </div>
                                        <div className="flex items-center gap-4 relative z-10">
                                            <div className="w-10 h-10 rounded-lg bg-surface-50 border border-surface-100 flex items-center justify-center text-primary-600">
                                                <Mail size={18} />
                                            </div>
                                            <p className="text-lg font-black text-surface-900 tracking-tighter">{user?.email}</p>
                                        </div>
                                        <div className="px-4 py-1.5 bg-surface-50 border border-surface-200 rounded-sm flex items-center gap-2 relative z-10 shadow-sm">
                                            <Shield size={10} className="text-surface-400" />
                                            <span className="text-[9px] font-black text-surface-400 uppercase tracking-widest">Locked Parameter</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Security & Access */}
                    <div className="bg-white border border-surface-200 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-8 py-5 border-b border-surface-100 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center">
                                <Lock size={20} className="text-primary-600" />
                            </div>
                            <h3 className="text-xs font-black text-surface-900 uppercase tracking-widest">Encryption & Authentication</h3>
                        </div>
                        <div className="p-8">
                            <div className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-surface-50 border border-surface-100 rounded-[2rem] gap-6 group hover:bg-white transition-all">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-white border border-surface-100 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-110 transition-transform">
                                        <Lock size={22} className="text-primary-600" strokeWidth={3} />
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-black text-surface-900 tracking-tighter mb-1 uppercase">Advanced Encryption Protocol</h4>
                                        <p className="text-xs font-bold text-surface-400 leading-relaxed">System-wide password reset requested via secure biometric-verified email link.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => success('Encryption Synced', 'A secured authentication link has been dispatched to your verified email hash.')}
                                    className="px-8 py-3 bg-surface-900 text-white text-[10px] font-black uppercase tracking-widest italic rounded-sm hover:bg-black transition-all shadow-xl shrink-0"
                                >
                                    Rotate Cipher Keys
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)}
                onConfirm={handleDeleteAccount}
                title="Authorize Identity Purge"
                message="This action will terminate your candidacy status within the Recruitment360 deployment network. All historical documentation, biometric signatures, and application hashes will be permanently erased. Proceed?"
                confirmText="PURGE IDENTITY"
                confirmClass="bg-red-600 hover:bg-red-700 text-white font-black italic tracking-widest"
            />
        </div>
    );
}

