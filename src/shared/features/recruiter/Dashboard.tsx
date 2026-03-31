import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { ApplicationService } from '@/services/ApplicationService';
import { QueueService } from '@/services/QueueService';
import { AuditService } from '@/services/AuditService';
import { formatDateTime, timeAgo } from '@/utils/formatters';
import { BarChart2, Clock, Users, CheckCircle2, XCircle, TrendingUp, ArrowRight, LayoutDashboard, Monitor, Shield, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/formatters';
import { Application } from '@/types/application';

export function RecruiterDashboard() {
    const { user } = useAuthStore();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        applications: [] as Application[],
        queue: [] as any[],
        auditLogs: [] as any[]
    });

    useEffect(() => {
        async function loadDashboardData() {
            if (!user) return;
            setLoading(true);
            try {
                const [apps, queueData, audits] = await Promise.all([
                    ApplicationService.getAll().catch(e => { console.error('Apps fetch fail:', e); return []; }),
                    QueueService.getTodayActive().catch(e => { console.error('Queue fetch fail:', e); return []; }),
                    AuditService.getAll().catch(e => { console.error('Audit fetch fail:', e); return []; })
                ]);
                setData({
                    applications: apps || [],
                    queue: queueData || [],
                    auditLogs: audits || []
                });
            } catch (error) {
                console.error("Critical dashboard data failure:", error);
            } finally {
                setLoading(false);
            }
        }
        loadDashboardData();
    }, [user]);

    const now = new Date();
    const today = now.toISOString().split('T')[0];

    const todayApps = data.applications.filter(a => a.applied_at?.startsWith(today)) || [];
    const pending = data.applications.filter(a => a.current_status === 'APPLIED') || [];
    const inProcess = data.applications.filter(a => ['INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW'].includes(a.current_status)) || [];
    const passed = data.applications.filter(a => a.current_status === 'PASSED') || [];
    const hired = data.applications.filter(a => a.current_status === 'HIRED') || [];

    const queue = data.queue.filter(q => q.status === 'WAITING') || [];
    const recentAudits = [...data.auditLogs]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 4);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] animate-pulse italic">
                    Initializing Command Matrix...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-10 animate-fade-in w-full p-2">
            {/* Page Header - Professional Terminal Style */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-surface-200">
                <div>
                    <h1 className="text-5xl font-black text-surface-900 tracking-tighter italic uppercase leading-none">Hi {user?.full_name?.split(' ')[0] ?? 'User'}, Who are we hiring today?</h1>
                    <div className="flex items-center gap-3 mt-4">
                        <span className="text-[10px] font-black bg-emerald-600 text-white px-3 py-1 rounded-sm uppercase tracking-[0.2em] italic shadow-sm">Online</span>
                        <p className="text-surface-500 text-[10px] uppercase tracking-[0.2em] font-black italic">
                            Agent: {user?.full_name} // Session: {today.replace(/-/g, '.')} // Position: {user?.role?.toUpperCase()}
                        </p>
                    </div>
                </div>
            </div>

            {/* Protocol Metric Grid (KPIs) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Total Entries', value: todayApps.length, sub: 'New entries today', icon: TrendingUp, color: 'text-primary-600' },
                    { label: 'Applicants in Queue', value: pending.length, sub: 'Queue', icon: Clock, color: 'text-vibrant-pink' },
                    { label: 'Waiting Applicants', value: queue.length, sub: 'Waiting', icon: Users, color: 'text-primary-700' },
                    { label: 'Passed', value: hired.length, sub: 'Passed', icon: CheckCircle2, color: 'text-emerald-600' },
                ].map(({ label, value, sub, icon: Icon, color }) => (
                    <div key={label} className="bg-white p-8 border border-surface-200 rounded-sm shadow-sm ring-1 ring-black/5 group hover:border-primary-500 transition-all relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-[0.03] group-hover:scale-110 transition-transform pointer-events-none">
                            <Icon size={80} />
                        </div>
                        <div className="flex items-start justify-between mb-6">
                            <span className="text-[10px] font-black text-surface-400 uppercase tracking-[0.25em] italic">{label}</span>
                            <div className="w-8 h-8 rounded-sm bg-surface-50 border border-surface-100 flex items-center justify-center shadow-inner">
                                <Icon size={14} className={color} />
                            </div>
                        </div>
                        <div className="flex items-baseline gap-3">
                            <p className="text-6xl font-black text-surface-900 tracking-tighter leading-none italic group-hover:text-primary-600 transition-colors uppercase">{value}</p>
                            <div className="flex flex-col">
                                <span className={cn("text-[10px] font-black uppercase tracking-widest italic leading-tight", color)}>MTD</span>
                                <span className="text-[9px] font-bold text-surface-400 uppercase italic">Metric Unit</span>
                            </div>
                        </div>
                        <div className="text-[10px] font-bold text-surface-500 uppercase tracking-widest mt-6 flex items-center gap-2 italic">
                            <div className="w-1.5 h-1.5 rounded-full bg-surface-200 group-hover:bg-primary-500 transition-colors" />
                            {sub}
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-12 gap-8">
                {/* Mission Control Panel (Quick Actions) */}
                <div className="lg:col-span-8 bg-white border border-surface-200 rounded-sm p-8 shadow-sm ring-1 ring-black/5">
                    <div className="flex items-center justify-between mb-8 border-b border-surface-100 pb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-sm bg-primary-600 shadow-lg">
                                <LayoutDashboard size={18} className="text-white" />
                            </div>
                            <div>
                                <h2 className="text-sm font-black text-surface-900 uppercase tracking-[0.2em] italic">Strategic Command Matrix</h2>
                                <p className="text-[9px] font-bold text-surface-400 uppercase italic mt-0.5">Global recruitment directives & control hooks</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse" />
                            <div className="w-1.5 h-1.5 rounded-full bg-surface-200" />
                            <div className="w-1.5 h-1.5 rounded-full bg-surface-200" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            { to: '/recruiter/requests', label: `Dossier Inspection`, count: pending.length, desc: 'Execute screening protocol', color: 'text-primary-600', icon: BarChart2 },
                            { to: '/recruiter/queue', label: 'Gateway Control', desc: 'Deploy live interview matrix', color: 'text-vibrant-pink', icon: Monitor },
                            { to: '/recruiter/applicants', label: 'Registry Archive', desc: `${inProcess.length} targets active in pipeline`, color: 'text-emerald-600', icon: Users },
                            { to: '/recruiter/rooms', label: 'Sector Grid', desc: 'Monitor physical station status', color: 'text-surface-700', icon: Shield },
                        ].map(({ to, label, count, desc, color, icon: Icon }) => (
                            <Link key={to} to={to} className="flex items-center gap-5 p-5 bg-surface-50/50 border border-surface-200 rounded-sm hover:border-primary-500 hover:bg-white hover:shadow-xl transition-all group relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-1 h-0 group-hover:h-full bg-primary-600 transition-all duration-300" />
                                <div className={cn("w-12 h-12 rounded-sm flex items-center justify-center shrink-0 border border-surface-200 bg-white shadow-sm transition-transform group-hover:scale-110")}>
                                    <Icon size={20} className={color} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-black text-surface-900 uppercase tracking-[0.1em] italic leading-none mb-1.5 group-hover:text-primary-700 transition-colors uppercase">
                                        {label} {count !== undefined && <span className="text-primary-600 ml-1.5 font-bold">[{count}]</span>}
                                    </p>
                                    <p className="text-[10px] font-bold text-surface-500 leading-tight italic max-w-[180px]">{desc}</p>
                                </div>
                                <ArrowRight size={14} className="text-surface-300 group-hover:text-primary-600 shrink-0 transition-all group-hover:translate-x-1" />
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Audit Logs */}
                <div className="lg:col-span-4 bg-white border border-surface-200 rounded-sm p-8 shadow-sm ring-1 ring-black/5 flex flex-col">
                    <div className="flex items-center justify-between mb-8 border-b border-surface-100 pb-6">
                        <div className="flex items-center gap-3">
                            <Clock size={16} className="text-primary-600" />
                            <h2 className="text-sm font-black text-surface-900 uppercase tracking-[0.2em] italic">Audit Logs</h2>
                        </div>
                        <span className="text-[9px] font-black text-surface-400 uppercase italic">Live Feed</span>
                    </div>

                    <div className="flex-1 space-y-4">
                        {recentAudits.length === 0 ? (
                            <div className="text-center py-20 bg-surface-50 rounded-sm border border-dashed border-surface-200">
                                <Clock size={24} className="text-surface-200 mx-auto mb-3" />
                                <p className="text-[10px] text-surface-400 font-black uppercase tracking-widest italic">Zero log activity</p>
                            </div>
                        ) : (
                            recentAudits.map(log => (
                                <div key={log.id} className="p-4 rounded-sm border border-surface-100 bg-white transition-all hover:translate-x-1 duration-300">
                                    <div className="flex items-start gap-4">
                                        <div className={cn("w-2 h-2 rounded-full mt-1 shrink-0", log.success ? "bg-emerald-600 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-red-600 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]")} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex justify-between items-start mb-1">
                                                <p className="text-[10px] font-black text-surface-900 uppercase tracking-tight leading-none italic">{log.action.replace(/_/g, ' ')}</p>
                                                <span className="text-[8px] font-bold text-surface-400 uppercase italic tracking-tighter">{timeAgo(log.created_at)}</span>
                                            </div>
                                            <p className="text-[10px] font-bold text-surface-500 leading-relaxed italic uppercase tracking-tighter truncate">
                                                Agent: {log.user_name} // Sector: {log.resource_type}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <Link to="/recruiter/audit" className="w-full mt-8 py-3 bg-surface-900 text-white text-[10px] font-black hover:bg-primary-700 transition-all uppercase tracking-[0.3em] rounded-sm italic shadow-lg active:scale-[0.98] text-center">
                        View Full Audit Trail
                    </Link>
                </div>
            </div>
        </div>
    );
}

