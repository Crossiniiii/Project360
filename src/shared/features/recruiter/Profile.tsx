import React, { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/common/Toast';
import { Mail, Phone, Building2, Key, Shield, Clock, Camera, Edit2 } from 'lucide-react';
import { cn, formatDate } from '@/utils/formatters';

export function RecruiterProfile() {
    const { user } = useAuthStore();
    const { success } = useToast();
    const [isHovering, setIsHovering] = useState(false);

    return (
        <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800 tracking-tight">Identity & Access</h1>
                    <p className="text-surface-500 text-sm">Manage your professional profile and security credentials.</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-sm uppercase tracking-widest flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Account Secure
                    </span>
                    <button onClick={() => success('Profile Edit', 'Profile editing mode activated.')} className="premium-btn flex items-center gap-2 px-4 py-1.5 rounded-sm shadow-sm transition-all text-xs">
                        <Edit2 size={14} /> Edit Identity
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Visual Identity Card */}
                <div className="lg:col-span-1">
                    <div className="bg-white border border-surface-200 rounded-xl overflow-hidden shadow-sm relative group">
                        <div className="h-32 bg-surface-50 relative overflow-hidden border-b border-surface-100">
                            <div className="absolute inset-0 bg-gradient-to-br from-primary-600/8 to-transparent" />
                        </div>
                        <div className="px-6 pb-6 relative">
                            <div
                                className="w-24 h-24 rounded-3xl border-4 border-white bg-white shadow-md absolute -top-12 left-6 flex items-center justify-center text-primary-700 font-bold text-4xl uppercase relative overflow-hidden cursor-pointer"
                                onMouseEnter={() => setIsHovering(true)}
                                onMouseLeave={() => setIsHovering(false)}
                            >
                                {isHovering ? (
                                    <div className="absolute inset-0 bg-primary-900/50 flex flex-col items-center justify-center text-white backdrop-blur-sm transition-all duration-200">
                                        <Camera size={24} className="mb-1" />
                                        <span className="text-[9px] uppercase tracking-widest font-bold">Upload</span>
                                    </div>
                                ) : null}
                                {user?.full_name.charAt(0)}
                            </div>

                            <div className="mt-14">
                                <h2 className="text-xl font-bold text-surface-900 tracking-tight uppercase">{user?.full_name}</h2>
                                <p className="text-sm font-semibold text-primary-600 mt-1">{user?.department || 'Human Resources'}</p>

                                <div className="mt-4 flex flex-col gap-2 border-t border-surface-200 pt-4">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-surface-500 font-semibold flex items-center gap-1.5"><Shield size={14} /> Tier</span>
                                        <span className="font-bold text-surface-800 uppercase tracking-widest border border-surface-200 px-2 py-0.5 rounded-sm bg-surface-50 text-[10px]">Recruiter</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-surface-500 font-semibold flex items-center gap-1.5"><Clock size={14} /> Joined</span>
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
                    <div className="bg-white border border-surface-200 rounded-xl shadow-sm">
                        <div className="px-6 py-4 border-b border-surface-200 bg-surface-50/50">
                            <h3 className="text-sm font-bold text-surface-800 uppercase tracking-widest flex items-center gap-2">
                                <Building2 size={16} className="text-primary-600" /> Professional Overview
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Full Legal Name</label>
                                    <p className="text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">{user?.full_name}</p>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Organizational Unit</label>
                                    <p className="text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">{user?.department || 'Talent Acquisition'}</p>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Primary Communication</label>
                                    <div className="flex items-center gap-2 text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">
                                        <Mail size={14} className="text-surface-400" />
                                        {user?.email}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Contact Sequence</label>
                                    <div className="flex items-center gap-2 text-sm font-semibold text-surface-900 border-b border-surface-200 pb-2">
                                        <Phone size={14} className="text-surface-400" />
                                        {user?.phone || '+1 (555) 000-0000'}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Security & Access */}
                    <div className="bg-white border border-surface-200 rounded-xl shadow-sm">
                        <div className="px-6 py-4 border-b border-surface-200 bg-surface-50/50">
                            <h3 className="text-sm font-bold text-surface-800 uppercase tracking-widest flex items-center gap-2">
                                <Shield size={16} className="text-vibrant-pink" /> Security & Credentials
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-surface-200 rounded-sm bg-surface-50 mb-4">
                                <div className="flex items-start gap-4 mb-4 sm:mb-0">
                                    <div className="w-10 h-10 rounded-full bg-white border border-surface-300 flex items-center justify-center shrink-0">
                                        <Key size={18} className="text-surface-600" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-bold text-surface-900 tracking-tight">Account Password</h4>
                                        <p className="text-[11px] text-surface-500 font-medium mt-1">Last changed 45 days ago. Ensure your password complies with the 90-day reset policy.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => success('Email Sent', 'Password reset instructions sent via secure channel.')}
                                    className="shrink-0 px-4 py-2 border border-surface-300 bg-white hover:bg-surface-50 text-surface-700 text-xs font-bold uppercase tracking-widest rounded-sm transition-all"
                                >
                                    Update Password
                                </button>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-surface-200 rounded-sm bg-surface-50">
                                <div className="flex items-start gap-4 mb-4 sm:mb-0">
                                    <div className="w-10 h-10 rounded-full bg-white border border-surface-300 flex items-center justify-center shrink-0">
                                        <Shield size={18} className="text-emerald-600" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-bold text-surface-900 tracking-tight">Two-Factor Authentication</h4>
                                        <p className="text-[11px] text-surface-500 font-medium mt-1">Multi-factor authentication is currently enabled via Authenticator application.</p>
                                    </div>
                                </div>
                                <button className="shrink-0 px-4 py-2 border border-surface-300 bg-surface-200 text-surface-500 text-xs font-bold uppercase tracking-widest rounded-sm cursor-not-allowed">
                                    Configured
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

