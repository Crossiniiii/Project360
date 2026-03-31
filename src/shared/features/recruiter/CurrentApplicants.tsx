import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApplicationService } from '@/services/ApplicationService';
import { RoomService } from '@/services/RoomService';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { useQueueStore } from '@/store/queueStore';
import { useToast } from '@/components/common/Toast';
import { formatDate, formatQueueNumber } from '@/utils/formatters';
import { Search, Eye, Hash, MapPin, Users, Filter, ChevronRight, LayoutList, Clock3, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/formatters';
import { useAuthStore } from '@/store/authStore';
import { TrackingProtocolModal } from '@/components/common/TrackingProtocolModal';

export function CurrentApplicants() {
    const { success, error } = useToast();
    const navigate = useNavigate();
    const { assignQueueNumber } = useQueueStore();
    const [search, setSearch] = useState('');
    const [assignModal, setAssignModal] = useState<{ appId: string; appName: string; applicantUserId: string } | null>(null);
    const [selectedRoom, setSelectedRoom] = useState('');
    const [allApplications, setAllApplications] = useState<any[]>([]);
    const [allRooms, setAllRooms] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal State
    const [selectedApplicant, setSelectedApplicant] = useState<any>(null);

    const { user } = useAuthStore();

    useEffect(() => {
        if (user) {
            loadData();
        }
    }, [user]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [fbApps, fbRooms] = await Promise.all([ApplicationService.getAll(), RoomService.getAll()]);
            setAllApplications(fbApps);
            setAllRooms(fbRooms);
        } catch (err) {
            console.error('Failed to load data:', err);
            error('Protocol Error', 'Failed to retrieve applicant payload.');
        } finally {
            setLoading(false);
        }
    };

    const inProcess = allApplications.filter(a =>
        ['INITIAL_INTERVIEW', 'QUEUE_ASSIGNED', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'CONDITIONAL', 'WAITLISTED', 'REJECTED'].includes(a.current_status) &&
        (!search || a.applicant_name.toLowerCase().includes(search.toLowerCase()) || a.position_title.toLowerCase().includes(search.toLowerCase()))
    );

    const availableRooms = allRooms.filter(r => r.status === 'AVAILABLE' && r.is_active);

    const handleAction = (applicant: any) => {
        setSelectedApplicant(applicant);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
                <span className="ml-3 text-xs font-bold text-surface-500 uppercase tracking-widest">Loading applicants...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Professional Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-surface-200">
                <div>
                    <div className="flex items-center gap-2 text-primary-600 text-[10px] font-bold uppercase tracking-widest mb-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-600 animate-pulse" />
                        Candidate Pipeline
                    </div>
                    <h1 className="text-2xl font-bold text-surface-800 tracking-tight flex items-center gap-2">
                        <Users size={24} className="text-primary-600" />
                        Management Console
                    </h1>
                    <p className="text-surface-500 text-xs mt-1 uppercase tracking-widest font-bold">Track and process active candidates through the lifecycle</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative group min-w-[280px]">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors" />
                        <input
                            type="text"
                            placeholder="Search applicants..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                        />
                    </div>
                </div>
            </div>

            <div className="bg-white border border-surface-300 rounded-sm shadow-sm overflow-hidden">
                {inProcess.length === 0 ? (
                    <div className="text-center py-20">
                        <LayoutList size={40} className="text-surface-200 mx-auto mb-4" />
                        <p className="text-xs text-surface-400 font-bold uppercase tracking-widest">No active candidates in pipeline.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-[10px] font-bold text-surface-500 uppercase tracking-widest bg-surface-50 border-b border-surface-200">
                                    <th className="px-6 py-4">Applicant Profile</th>
                                    <th className="px-6 py-4">Position Focus</th>
                                    <th className="px-6 py-4">Pipeline Phase</th>
                                    <th className="px-6 py-4 text-center">Entry Pass</th>
                                    <th className="px-6 py-4 text-right">Directives</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                <AnimatePresence mode="popLayout">
                                    {inProcess.map((app: any, index: number) => (
                                        <motion.tr
                                            key={app.id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: index * 0.02 }}
                                            onClick={() => handleAction(app)}
                                            className="hover:bg-surface-50 transition-all cursor-pointer group"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 bg-primary-50 border border-primary-100 rounded-sm flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                        <span className="text-sm font-bold text-primary-700 uppercase">{app.applicant_name.charAt(0)}</span>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-surface-900 group-hover:text-primary-700 transition-colors uppercase tracking-tight truncate">{app.applicant_name}</p>
                                                        <p className="text-[9px] text-surface-400 font-semibold truncate lowercase">{app.applicant_email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-xs font-bold text-surface-800 uppercase tracking-tight">{app.position_title}</p>
                                                <p className="text-[9px] text-primary-600 font-bold uppercase tracking-widest mt-0.5">{app.department}</p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="scale-90 origin-left">
                                                    <StatusBadge status={app.current_status} />
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col items-center">
                                                    <span className={cn(
                                                        "text-[10px] font-bold tracking-widest px-3 py-1 rounded-sm border uppercase",
                                                        app.queue_number ? 'text-primary-700 border-primary-200 bg-primary-50' : 'text-surface-400 border-surface-200 bg-surface-50'
                                                    )}>
                                                        {app.queue_number ? formatQueueNumber(app.queue_number) : 'N/A'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button onClick={() => handleAction(app)}
                                                        className="px-3 py-1.5 text-[9px] font-bold text-surface-500 hover:text-primary-700 border border-surface-300 hover:border-primary-400 rounded-sm transition-all uppercase tracking-widest flex items-center gap-1.5"
                                                    >
                                                        <Eye size={12} /> View
                                                    </button>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-widest text-surface-400 px-2 mt-4">
                <span>Unified Governance Infrastructure</span>
                <span className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    Synchronized Pipeline Activity
                </span>
            </div>

            <AnimatePresence>
                {selectedApplicant && (
                    <TrackingProtocolModal
                        applicant={selectedApplicant}
                        onClose={() => setSelectedApplicant(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
