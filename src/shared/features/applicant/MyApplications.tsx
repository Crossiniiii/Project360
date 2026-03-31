import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { ApplicationService } from '@/services/ApplicationService';
import { formatQueueNumber, timeAgo } from '@/utils/formatters';
import { Search, Filter, Calendar, Briefcase, Rocket, ArrowRight, Clock, Activity, ChevronDown } from 'lucide-react';
import { ApplicationStatus } from '@/types';
import { useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';

export function MyApplications() {
    const { user } = useAuthStore();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>('ALL');
    const [firestoreApps, setFirestoreApps] = useState<any[]>([]);

    useEffect(() => {
        if (!user) return;
        ApplicationService.getMyJourney(user.id).then((apps: any) => {
            setFirestoreApps(apps);
        }).catch(console.error);
    }, [user?.id]);

    const myApps = firestoreApps.filter(a => {
        const matchesSearch = !search || a.position_title.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === 'ALL' || a.current_status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <div className="space-y-10 animate-fade-in pb-12 max-w-7xl mx-auto px-6">
            {/* Header Section */}
            <div className="flex flex-col gap-1">
                <h1 className="text-3xl font-bold text-surface-950 tracking-tight">Applications</h1>
                <p className="text-surface-500 text-sm font-medium">
                    Manage and track your active career submissions across the platform.
                </p>
            </div>


            <div className="space-y-8 animate-fade-in">
                {/* Controls */}
                <div className="flex flex-col lg:flex-row gap-4 items-center">
                    <div className="relative flex-1 group w-full">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search by position..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-white border border-surface-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary-500/10 focus:border-primary-500 transition-all shadow-sm focus:shadow-md outline-none"
                        />
                    </div>
                    <div className="flex items-center gap-4 w-full lg:w-auto">
                        <div className="relative w-full lg:w-72">
                            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" size={16} />
                            <select
                                value={statusFilter}
                                onChange={e => setStatusFilter(e.target.value as ApplicationStatus | 'ALL')}
                                className="w-full pl-11 pr-10 py-3 bg-white border border-surface-200 rounded-xl text-sm font-semibold text-surface-900 focus:ring-2 focus:ring-primary-500/10 focus:border-primary-500 transition-all shadow-sm outline-none cursor-pointer appearance-none"
                            >
                                <option value="ALL">All Statuses</option>
                                {['APPLIED', 'INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'FAILED', 'HIRED', 'REJECTED'].map(s => (
                                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                                ))}
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none">
                                <ChevronDown size={14} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* List */}
                {myApps.length === 0 ? (
                    <div className="bg-white border border-dashed border-surface-200 rounded-2xl text-center py-24 px-10">
                        <div className="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-surface-100 shadow-inner text-surface-300">
                            <Briefcase size={28} />
                        </div>
                        <h3 className="text-xl font-bold text-surface-900 mb-2">No applications found</h3>
                        <p className="text-surface-500 text-sm mb-10 max-w-xs mx-auto leading-relaxed">
                            {search || statusFilter !== 'ALL'
                                ? "We couldn't find any submissions matching your search criteria."
                                : "You haven't applied for any positions yet. Ready to start?"}
                        </p>
                        <Link
                            to="/applicant/apply"
                            className="px-8 py-3 bg-primary-600 text-white text-sm font-bold rounded-xl shadow-lg hover:bg-primary-700 transition-all active:scale-95 shadow-primary-500/20"
                        >
                            Browse Open Roles
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-5">
                        {myApps.map((app) => (
                            <div key={app.id} className="bg-white border border-surface-200 rounded-2xl hover:border-primary-200 transition-all shadow-sm hover:shadow-lg group p-8 relative overflow-hidden">
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                                    <div className="flex items-center gap-6">
                                        <div className="w-16 h-16 bg-primary-50 border border-primary-100 rounded-xl flex items-center justify-center text-primary-600 font-bold text-3xl group-hover:bg-primary-600 group-hover:text-white transition-all shadow-sm">
                                            {app.position_title.charAt(0)}
                                        </div>
                                        <div>
                                            <div className="flex flex-wrap items-center gap-3 mb-2">
                                                <h3 className="text-xl font-bold text-surface-900 tracking-tight group-hover:text-primary-600 transition-colors">
                                                    {app.position_title}
                                                </h3>
                                                <div className="px-2.5 py-0.5 bg-surface-50 border border-surface-200 rounded-full text-[10px] font-bold text-surface-600 uppercase tracking-wider shadow-xs">
                                                    {app.current_status.replace(/_/g, ' ')}
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-surface-500">
                                                <span className="flex items-center gap-1.5"><Rocket size={14} className="text-surface-400" /> {app.department}</span>
                                                <span className="flex items-center gap-1.5"><Calendar size={14} className="text-surface-400" /> {timeAgo(app.applied_at)}</span>
                                                <span className="text-primary-600 font-mono font-bold">#{app.id.slice(0, 6).toUpperCase()}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col lg:items-end gap-5 shrink-0 relative z-10">
                                        <div className="flex items-center gap-8">
                                            <div className="text-right">
                                                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mb-1">Queue ID</p>
                                                <p className="text-lg font-bold text-surface-950 tracking-tight">
                                                    {app.queue_number ? `Q${formatQueueNumber(app.queue_number).replace('#', '')}` : '—'}
                                                </p>
                                            </div>
                                            <div className="text-right border-l border-surface-100 pl-8">
                                                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mb-1">Dossier Manager</p>
                                                <p className="text-lg font-bold text-surface-950 tracking-tight whitespace-nowrap">
                                                    {app.assigned_recruiter_name || 'System Auto'}
                                                </p>
                                            </div>
                                        </div>
                                        <Link
                                            to="/applicant/tracker"
                                            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-surface-50 hover:bg-primary-600 border border-surface-200 hover:border-primary-600 text-[11px] font-bold text-surface-700 hover:text-white uppercase tracking-wider rounded-xl shadow-sm hover:shadow-md transition-all group/btn"
                                        >
                                            Track Progress <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                                        </Link>
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div className="mt-8 pt-8 border-t border-surface-100 relative">
                                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-surface-500 mb-3">
                                        <span className="flex items-center gap-1.5 text-primary-600"><Activity size={12} /> Sync Status: {app.current_status.replace(/_/g, ' ')}</span>
                                        <span className="flex items-center gap-1.5"><Clock size={12} /> Updated {timeAgo(app.updated_at)}</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-surface-100 rounded-full overflow-hidden border border-surface-50 shadow-inner">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{
                                                width: ['APPLIED', 'INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'HIRED'].includes(app.current_status)
                                                    ? `${(['APPLIED', 'INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'HIRED'].indexOf(app.current_status) + 1) * 16.6}%`
                                                    : '0%'
                                            }}
                                            className="h-full bg-primary-600 shadow-[2px_0_12px_rgba(37,99,235,0.4)]"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
