import React, { useEffect, useState } from 'react';
import { AuditService } from '@/services/AuditService';
import { useAuthStore } from '@/store/authStore';
import { formatDateTime } from '@/utils/formatters';
import { Shield, CheckCircle, XCircle, Search, Filter, History, Loader2 } from 'lucide-react';
import { cn } from '@/utils/formatters';

export function RecruiterAudit() {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const { user } = useAuthStore();

    useEffect(() => {
        const loadLogs = async () => {
            if (!user) return;
            setLoading(true);
            try {
                const data = await AuditService.getAll();
                setLogs(data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
            } catch (error) {
                console.error("Failed to load audit logs:", error);
            } finally {
                setLoading(false);
            }
        };
        loadLogs();
    }, [user]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] animate-pulse italic">
                    Accessing Secure Registry...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Professional Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-surface-200">
                <div>
                    <div className="flex items-center gap-2 text-primary-600 text-[10px] font-black uppercase tracking-[0.25em] mb-4 italic">
                        <div className="w-2 h-2 rounded-full bg-primary-600 animate-pulse" />
                        Governance Protocol // Sector 9
                    </div>
                    <h1 className="text-3xl font-black text-surface-800 tracking-tighter flex items-center gap-3 italic uppercase">
                        <Shield size={24} className="text-primary-600" />
                        System Audit Trail
                    </h1>
                    <p className="text-surface-400 text-[10px] mt-1.5 uppercase tracking-[0.3em] font-black italic">Security Log Matrix & Lifecycle Tracking</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative group min-w-[280px]">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors" />
                        <input
                            type="text"
                            placeholder="Snapshot log search..."
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                        />
                    </div>
                </div>
            </div>

            <div className="bg-white border border-surface-300 rounded-sm shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] bg-surface-50 border-b border-surface-200 italic shadow-sm">
                                <th className="px-6 py-4 font-black">Event Chronology</th>
                                <th className="px-6 py-4 font-black">Directive Action</th>
                                <th className="px-6 py-4 font-black">Initiating Agent</th>
                                <th className="px-6 py-4 font-black">Resource Sector</th>
                                <th className="px-6 py-4 text-center font-black">Outcome Authority</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {logs.map(log => (
                                <tr key={log.id} className="hover:bg-surface-50 transition-colors group">
                                    <td className="px-6 py-4 text-[10px] font-bold text-surface-400 whitespace-nowrap tracking-tight uppercase">
                                        {formatDateTime(log.created_at)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-primary-50 text-primary-700 text-[9px] font-bold uppercase tracking-tight border border-primary-100">
                                            {log.action.replace(/_/g, ' ')}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-sm bg-surface-100 flex items-center justify-center border border-surface-200 group-hover:bg-primary-50 group-hover:border-primary-200 transition-colors">
                                                <span className="text-xs font-bold text-surface-600 group-hover:text-primary-700">{(log.user_name || 'U').charAt(0)}</span>
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-surface-800 uppercase tracking-tight leading-none group-hover:text-primary-700 transition-colors">
                                                    {log.user_name || 'System Auto'}
                                                </p>
                                                {log.user_role && (
                                                    <p className="text-[9px] text-surface-400 font-bold uppercase tracking-widest mt-1.5">{log.user_role}</p>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-[10px] text-surface-500 font-bold uppercase tracking-widest opacity-80">{log.resource_type || 'CORE'}</p>
                                        <p className="text-[9px] text-surface-400 font-mono mt-1 opacity-60 tracking-tighter">{log.ip_address || '0.0.0.0'}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-center">
                                            {log.success ? (
                                                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-emerald-50 border border-emerald-100 text-emerald-700">
                                                    <CheckCircle size={12} />
                                                    <span className="text-[9px] font-bold uppercase tracking-tight">Authorized</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-red-50 border border-red-100 text-red-700">
                                                    <XCircle size={12} />
                                                    <span className="text-[9px] font-bold uppercase tracking-tight">Flagged</span>
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="px-6 py-4 bg-surface-50 border-t border-surface-200 flex items-center justify-between">
                    <p className="text-[9px] text-surface-400 font-bold uppercase tracking-widest">{logs.length} Total Lifecycle Logs Archived</p>
                    <div className="flex gap-1">
                        {[1, 2, 3].map(i => (
                            <button key={i} className={cn(
                                "w-7 h-7 rounded-sm flex items-center justify-center text-[9px] font-bold transition-all border",
                                i === 1 ? "bg-white text-primary-700 border-primary-500 shadow-sm" : "bg-white border-surface-200 text-surface-400 hover:text-surface-700 hover:border-surface-400"
                            )}>
                                {i}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

