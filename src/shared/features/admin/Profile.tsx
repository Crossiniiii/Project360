import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/common/Toast';
import { Mail, Phone, Building2, Shield, Clock, Camera, Edit2, Key, Server, Database } from 'lucide-react';
import { formatDate } from '@/utils/formatters';

export function AdminProfile() {
    const { user } = useAuthStore();
    const { success } = useToast();
    const [isHovering, setIsHovering] = useState(false);

    return (
        <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800 tracking-tight">System Identity Management</h1>
                    <p className="text-surface-500 text-sm">Manage administrative credentials and root-level access controls.</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-[#d13438] bg-red-50 border border-red-200 px-3 py-1.5 rounded-sm uppercase tracking-widest flex items-center gap-1.5 shadow-sm">
                        <Shield size={12} className="text-[#d13438]" />
                        Root Access
                    </span>
                    <button onClick={() => success('Admin Override', 'Elevation requested for profile modification.')} className="premium-btn !bg-surface-800 hover:!bg-surface-900 border-surface-900 flex items-center gap-2 px-4 py-1.5 rounded-sm shadow-md transition-all text-xs">
                        <Edit2 size={14} /> Modify Auth Profile
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Visual Identity Card */}
                <div className="lg:col-span-1">
                    <div className="bg-white border border-surface-300 rounded-sm overflow-hidden shadow-sm relative group">
                        <div className="h-32 bg-surface-900 w-full relative overflow-hidden">
                            <div className="absolute inset-0 opacity-20">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
                            </div>
                        </div>
                        <div className="px-6 pb-6 relative">
                            <div
                                className="w-24 h-24 rounded-sm border-4 border-white bg-white shadow-md absolute -top-12 left-6 flex items-center justify-center text-surface-900 font-black text-4xl uppercase relative overflow-hidden cursor-pointer"
                                onMouseEnter={() => setIsHovering(true)}
                                onMouseLeave={() => setIsHovering(false)}
                            >
                                {isHovering ? (
                                    <div className="absolute inset-0 bg-surface-900/80 flex flex-col items-center justify-center text-white backdrop-blur-sm transition-all duration-200">
                                        <Camera size={24} className="mb-1 text-primary-400" />
                                        <span className="text-[9px] uppercase tracking-widest font-bold text-primary-400">Configure</span>
                                    </div>
                                ) : null}
                                {user?.full_name.charAt(0)}
                            </div>

                            <div className="mt-14">
                                <h2 className="text-xl font-bold text-surface-900 tracking-tight uppercase flex items-center gap-2">
                                    {user?.full_name}
                                </h2>
                                <p className="text-sm font-semibold text-[#d13438] mt-1 flex items-center gap-1.5">
                                    <Server size={14} /> Systems Administrator
                                </p>

                                <div className="mt-4 flex flex-col gap-2 border-t border-surface-200 pt-4">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-surface-500 font-semibold flex items-center gap-1.5"><Database size={14} /> Clearance</span>
                                        <span className="font-bold text-[#d13438] uppercase tracking-widest border border-red-200 px-2 py-0.5 rounded-sm bg-red-50 text-[10px]">Level 5 (Max)</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-surface-500 font-semibold flex items-center gap-1.5"><Clock size={14} /> Provisioned</span>
                                        <span className="font-bold text-surface-800">{formatDate(user?.created_at || new Date().toISOString())}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Details & Security */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Professional Details */}
                    <div className="bg-white border border-surface-300 rounded-sm shadow-sm transition-all">
                        <div className="px-6 py-4 border-b border-surface-200 bg-surface-50/50">
                            <h3 className="text-sm font-bold text-surface-800 uppercase tracking-widest flex items-center gap-2">
                                <Building2 size={16} className="text-surface-600" /> Administrative Identity
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Master Account Name</label>
                                    <p className="text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">{user?.full_name}</p>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Infrastructure Unit</label>
                                    <p className="text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">{user?.department || 'IT Operations'}</p>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Admin Email Protocol</label>
                                    <div className="flex items-center gap-2 text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">
                                        <Mail size={14} className="text-surface-400" />
                                        {user?.email}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Emergency Contact Sequence</label>
                                    <div className="flex items-center gap-2 text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">
                                        <Phone size={14} className="text-surface-400" />
                                        {user?.phone || '—'}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Security & Access */}
                    <div className="bg-white border border-surface-300 rounded-sm shadow-sm transition-all">
                        <div className="px-6 py-4 border-b border-surface-200 bg-[#d13438]/5">
                            <h3 className="text-sm font-bold text-surface-800 uppercase tracking-widest flex items-center gap-2">
                                <Shield size={16} className="text-[#d13438]" /> Root Security Settings
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-surface-200 rounded-sm bg-surface-50 mb-4">
                                <div className="flex items-start gap-4 mb-4 sm:mb-0">
                                    <div className="w-10 h-10 rounded-full bg-white border border-surface-300 flex items-center justify-center shrink-0">
                                        <Key size={18} className="text-[#d13438]" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-bold text-surface-900 tracking-tight">Root Password Rotation</h4>
                                        <p className="text-[11px] text-surface-500 font-medium mt-1">Admin accounts require a mandatory cryptographic key rotation every 30 days.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => success('Protocol Initiated', 'Crypto-key rotation protocol dispatched.')}
                                    className="shrink-0 px-4 py-2 border border-[#d13438] bg-white hover:bg-red-50 text-[#d13438] text-xs font-bold uppercase tracking-widest rounded-sm transition-all shadow-sm"
                                >
                                    Force Key Rotation
                                </button>
                            </div>

                            <div className="flex items-center gap-3 mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-sm">
                                <Shield size={20} className="text-yellow-600 shrink-0" />
                                <div className="text-xs font-medium text-yellow-800">
                                    <strong>Admin Privilege Warning:</strong> Changes to infrastructure identity affect all global systems. Proceed with maximum caution.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

