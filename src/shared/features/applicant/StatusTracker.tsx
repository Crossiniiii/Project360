import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { ApplicationService } from '@/services/ApplicationService';
import { StatusHistoryRepository } from '@/shared/repositories/StatusHistoryRepository';
import { cn, timeAgo } from '@/utils/formatters';
import {
    Clock, Briefcase, CheckCircle2, Rocket,
    Shield, LayoutGrid, FileText, Users,
    Zap, Activity, ChevronRight,
    MapPin, ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function StatusTracker() {
    const { user } = useAuthStore();
    const [firestoreApps, setFirestoreApps] = useState<any[]>([]);
    const [statusHistory, setStatusHistory] = useState<any[]>([]);
    const [selectedAppId, setSelectedAppId] = React.useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        ApplicationService.getMyJourney(user.id).then((apps: any) => {
            setFirestoreApps(apps);
        }).catch(console.error);
    }, [user?.id]);

    const myApps = firestoreApps;

    const latestApp = myApps.find(a => a.id === selectedAppId) || myApps[0];

    useEffect(() => {
        if (!latestApp) {
            setStatusHistory([]);
            return;
        }
        StatusHistoryRepository.getByApplicationId(latestApp.id).then(history => {
            setStatusHistory(history);
        }).catch(console.error);
    }, [latestApp?.id]);

    if (myApps.length === 0) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-12 text-center bg-white border border-surface-200 rounded-2xl shadow-sm px-6">
                <div className="w-20 h-20 bg-surface-50 border border-surface-100 rounded-full flex items-center justify-center mb-8 shadow-inner text-surface-300">
                    <Rocket size={40} />
                </div>
                <h2 className="text-2xl font-bold text-surface-900 mb-2">No Active Applications</h2>
                <p className="text-surface-500 mb-10 max-w-sm text-sm font-medium leading-relaxed">
                    You haven't submitted any applications yet. Browse positions to start your career journey.
                </p>
                <Link to="/applicant/apply" className="px-10 py-3.5 bg-primary-600 text-white font-bold text-sm rounded-xl shadow-lg hover:bg-primary-700 transition-all active:scale-95 shadow-primary-500/20">
                    Browse Open Roles
                </Link>
            </div>
        );
    }

    const history = statusHistory;

    const stages = [
        { id: 'pending', label: 'Applied', icon: FileText, status: 'APPLIED' },
        { id: 'initial', label: 'Interview', icon: Users, status: ['INITIAL_INTERVIEW', 'QUEUE_ASSIGNED', 'INTERVIEW_IN_PROGRESS'] },
        { id: 'assessment', label: 'Assessment', icon: LayoutGrid, status: 'ASSESSMENT' },
        { id: 'final', label: 'Review', icon: Shield, status: 'FINAL_INTERVIEW' },
        { id: 'verdict', label: 'Verdict', icon: CheckCircle2, status: ['PASSED', 'FAILED', 'HIRED', 'REJECTED'] }
    ];

    const getStageStatus = (stage: typeof stages[0]) => {
        if (!latestApp) return 'pending';
        const statusOrder = [
            'APPLIED',
            'INITIAL_INTERVIEW', 'QUEUE_ASSIGNED', 'INTERVIEW_IN_PROGRESS',
            'ASSESSMENT',
            'FINAL_INTERVIEW',
            'PASSED', 'FAILED', 'HIRED', 'REJECTED'
        ];
        const currentIdx = statusOrder.indexOf(latestApp.current_status);
        const stageStatuses = Array.isArray(stage.status) ? stage.status : [stage.status];
        const stageIdx = Math.max(...stageStatuses.map(s => statusOrder.indexOf(s)));
        if (currentIdx > stageIdx) return 'completed';
        if (stageStatuses.includes(latestApp.current_status)) return 'current';
        return 'upcoming';
    };

    return (
        <div className="w-full animate-fade-in space-y-10 px-6 max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
                {!selectedAppId ? (
                    <motion.div
                        key="grid"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-8"
                    >
                        <div className="flex flex-col gap-1">
                            <h2 className="text-3xl font-bold text-surface-950 tracking-tight">Status Tracker</h2>
                            <p className="text-sm font-medium text-surface-500">Real-time status updates for your submitted applications.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {myApps.map((app) => (
                                <motion.button
                                    key={app.id}
                                    layoutId={app.id}
                                    onClick={() => setSelectedAppId(app.id)}
                                    whileHover={{ y: -4 }}
                                    className="bg-white border border-surface-200 p-8 rounded-2xl text-left flex flex-col justify-between group shadow-sm hover:shadow-xl hover:border-primary-200 transition-all min-h-[340px] relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                                        <Rocket size={120} />
                                    </div>

                                    <div className="space-y-6 relative z-10">
                                        <div className="flex items-center justify-between">
                                            <div className="px-2.5 py-1 bg-primary-600 text-white text-[10px] font-bold uppercase tracking-wider rounded-lg shadow-md shadow-primary-500/20">
                                                Active Status
                                            </div>
                                            <span className="text-[10px] font-bold text-surface-400 font-mono">#{app.id.slice(-8).toUpperCase()}</span>
                                        </div>

                                        <h3 className="text-2xl font-bold text-surface-900 tracking-tight group-hover:text-primary-600 transition-colors leading-tight">
                                            {app.position_title}
                                        </h3>

                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2 text-xs font-semibold text-surface-600">
                                                <Briefcase size={14} className="text-primary-500" /> {app.department}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs font-medium text-surface-400">
                                                <MapPin size={14} /> Global Cluster
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-6 border-t border-surface-100 flex items-end justify-between relative z-10">
                                        <div>
                                            <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider mb-2">Current Phase</p>
                                            <div className="text-sm font-bold text-surface-950 flex items-center">
                                                <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse mr-2" />
                                                {app.current_status.replace(/_/g, ' ')}
                                            </div>
                                        </div>
                                        <div className="w-10 h-10 bg-surface-50 border border-surface-100 rounded-xl flex items-center justify-center text-surface-400 group-hover:bg-primary-600 group-hover:text-white group-hover:border-primary-600 transition-all shadow-sm">
                                            <ChevronRight size={20} />
                                        </div>
                                    </div>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="details"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-10"
                    >
                        <div className="lg:col-span-8 space-y-8">
                            <button
                                onClick={() => setSelectedAppId(null)}
                                className="flex items-center gap-2 text-xs font-bold text-surface-500 hover:text-primary-600 transition-colors px-1 group"
                            >
                                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                                Back to All Applications
                            </button>

                            <div className="bg-white border border-surface-200 rounded-2xl p-10 shadow-lg relative overflow-hidden">
                                {latestApp && (
                                    <div className="relative z-10">
                                        <div className="flex items-center gap-2.5 text-xs font-bold text-primary-600 mb-10">
                                            <Activity size={16} className="animate-pulse" /> Journey Synchronized
                                        </div>

                                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-10 border-b border-surface-100">
                                            <div>
                                                <h2 className="text-4xl font-bold text-surface-950 tracking-tight mb-4">
                                                    {latestApp.position_title}
                                                </h2>
                                                <div className="flex items-center gap-4">
                                                    <span className="bg-surface-900 text-white px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider">
                                                        {latestApp.department}
                                                    </span>
                                                    <span className="text-[11px] font-bold text-surface-400 uppercase tracking-widest">
                                                        REF: {latestApp.id.slice(-10).toUpperCase()}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col md:items-end gap-3 shrink-0">
                                                <div className="px-4 py-1.5 border border-primary-200 bg-primary-50 rounded-full text-xs font-bold text-primary-700 tracking-wide shadow-sm">
                                                    {latestApp.current_status.replace(/_/g, ' ')}
                                                </div>
                                                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">Current Status</p>
                                            </div>
                                        </div>

                                        {/* Simplified Stepper */}
                                        <div className="relative mt-16 mb-8 px-4">
                                            <div className="absolute top-6 left-0 right-0 h-1 bg-surface-100 rounded-full" />
                                            <div className="relative flex justify-between">
                                                {stages.map((stage, _idx) => {
                                                    const status = getStageStatus(stage);
                                                    return (
                                                        <div key={stage.id} className="flex flex-col items-center w-1/5 group">
                                                            <div className={cn(
                                                                "w-12 h-12 rounded-xl flex items-center justify-center border-2 transition-all mb-4 relative z-10",
                                                                status === 'completed'
                                                                    ? "bg-primary-600 border-primary-600 text-white"
                                                                    : status === 'current'
                                                                        ? "bg-white border-primary-600 text-primary-600 shadow-[0_0_15px_rgba(37,99,235,0.2)] font-bold"
                                                                        : "bg-surface-50 border-surface-200 text-surface-300"
                                                            )}>
                                                                {status === 'completed' ? <CheckCircle2 size={24} /> : <stage.icon size={22} />}
                                                            </div>
                                                            <div className="text-center">
                                                                <p className={cn(
                                                                    "text-[10px] font-bold uppercase tracking-wider leading-tight",
                                                                    status === 'current' ? "text-primary-600" : status === 'completed' ? "text-surface-900" : "text-surface-400"
                                                                )}>
                                                                    {stage.label}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-6">
                                <h3 className="text-sm font-bold text-surface-900 flex items-center gap-2.5 px-2">
                                    <Clock size={18} className="text-primary-600" />
                                    Activity History
                                </h3>
                                <div className="space-y-4">
                                    {history.slice().reverse().map((entry, _idx) => (
                                        <div key={entry.id} className="bg-white border border-surface-200 p-6 rounded-2xl shadow-sm hover:border-primary-200 transition-all flex flex-col gap-4">
                                            <div className="flex items-center justify-between">
                                                <h4 className="text-sm font-bold text-surface-900">
                                                    Status updated to <span className="text-primary-600">{entry.to_status.replace(/_/g, ' ')}</span>
                                                </h4>
                                                <span className="text-[10px] font-bold text-surface-400 uppercase tracking-wider bg-surface-50 px-2 py-1 rounded-lg border border-surface-100">
                                                    {timeAgo(entry.changed_at)}
                                                </span>
                                            </div>
                                            {entry.notes && (
                                                <p className="text-xs text-surface-500 font-medium leading-relaxed italic border-l-2 border-primary-200 pl-4 py-1">
                                                    "{entry.notes}"
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-4 space-y-8">
                            {latestApp && (
                                <>
                                    <div className="bg-surface-950 p-8 rounded-2xl text-white shadow-xl relative overflow-hidden group border border-white/5">
                                        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
                                            <Shield size={160} />
                                        </div>
                                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary-400 mb-8">Dossier Manager</h3>
                                        <div className="flex items-center gap-5 mb-8 relative z-10">
                                            <div className="w-14 h-14 bg-white/10 rounded-xl flex items-center justify-center text-white font-bold text-2xl border border-white/10 shadow-2xl backdrop-blur-md">
                                                {latestApp.assigned_recruiter_name?.charAt(0) || 'R'}
                                            </div>
                                            <div>
                                                <p className="text-lg font-bold tracking-tight text-white mb-0.5">{latestApp.assigned_recruiter_name || 'Recruiter'}</p>
                                                <p className="text-[10px] font-medium text-surface-400 uppercase tracking-widest">Active Manager</p>
                                            </div>
                                        </div>
                                        <button className="w-full py-3 bg-primary-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-primary-500 transition-all shadow-lg shadow-primary-500/20 active:scale-95 relative z-10">
                                            Message Manager
                                        </button>
                                    </div>

                                    <div className="bg-white border border-surface-200 p-8 rounded-2xl shadow-sm space-y-6">
                                        <h3 className="text-xs font-bold text-surface-500 uppercase tracking-wider border-b border-surface-50 pb-4">Application Details</h3>
                                        <div className="space-y-5">
                                            <div className="space-y-1.5">
                                                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Location Cluster</p>
                                                <p className="text-xs font-semibold text-surface-900 flex items-center gap-2">
                                                    <MapPin size={14} className="text-primary-500" /> Remote / New York
                                                </p>
                                            </div>
                                            <div className="space-y-1.5">
                                                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Protocol Type</p>
                                                <p className="text-xs font-semibold text-surface-900 flex items-center gap-2">
                                                    <Briefcase size={14} className="text-primary-500" /> Full-Time Role
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-6 bg-primary-50 border border-primary-100 rounded-2xl relative overflow-hidden group">
                                        <div className="flex items-center gap-3 text-primary-700 font-bold text-[11px] uppercase tracking-wider mb-3">
                                            <Zap size={16} /> Notification Sync
                                        </div>
                                        <p className="text-[11px] text-primary-600 font-semibold leading-relaxed opacity-80 relative z-10">
                                            Updates are synchronized automatically. For urgent matters, please use the direct message channel with your manager.
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
