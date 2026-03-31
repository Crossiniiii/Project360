import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, CheckCircle2, Activity, Shield,
    FileText, Users, LayoutGrid, Check,
    MapPin, Info, ChevronDown, ChevronUp
} from 'lucide-react';
import { cn, timeAgo, formatDateTime } from '@/utils/formatters';
import { StatusHistoryRepository } from '@/shared/repositories/StatusHistoryRepository';

interface TrackingProtocolModalProps {
    applicant: any;
    onClose: () => void;
}

export function TrackingProtocolModal({ applicant, onClose }: TrackingProtocolModalProps) {
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showHistory, setShowHistory] = useState(true);

    useEffect(() => {
        const loadHistory = async () => {
            try {
                const data = await StatusHistoryRepository.getByApplicationId(applicant.id);
                setHistory(data);
            } catch (err) {
                console.error('Failed to load history:', err);
            } finally {
                setLoading(false);
            }
        };
        loadHistory();
    }, [applicant.id]);

    const stages = [
        { id: 'APPLIED', label: 'Application', icon: FileText },
        { id: 'INITIAL_INTERVIEW', label: 'Initial Interview', icon: Users, aliases: ['QUEUE_ASSIGNED'] },
        { id: 'ASSESSMENT', label: 'Assessment', icon: LayoutGrid },
        { id: 'FINAL_INTERVIEW', label: 'Final Interview', icon: Shield },
        { id: 'PASSED', label: 'Verdict', icon: CheckCircle2, aliases: ['FAILED', 'HIRED', 'REJECTED'] }
    ];

    const getStatusIndex = (status: string) => {
        if (['PASSED', 'HIRED', 'REJECTED', 'FAILED'].includes(status)) return 4;
        if (status === 'FINAL_INTERVIEW') return 3;
        if (status === 'ASSESSMENT') return 2;
        if (['INITIAL_INTERVIEW', 'QUEUE_ASSIGNED'].includes(status)) return 1;
        return 0; // APPLIED
    };

    const currentIdx = getStatusIndex(applicant.current_status);

    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-8">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-surface-950/40 backdrop-blur-md"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-4xl bg-white shadow-[0_40px_120px_-20px_rgba(0,0,0,0.5)] overflow-hidden rounded-sm flex flex-col max-h-[90vh] border border-surface-200"
            >
                {/* Header Section */}
                <div className="px-10 py-10 border-b border-surface-100 bg-white flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-[#0078d4] rounded-md flex items-center justify-center text-white text-3xl font-bold">
                            {applicant.applicant_name.charAt(0)}
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-[#0078d4] uppercase tracking-wider mb-1">Status Tracking</p>
                            <h2 className="text-3xl font-bold text-surface-900 tracking-tight leading-none">{applicant.applicant_name}</h2>
                            <div className="flex items-center gap-3 mt-2 text-[12px] font-semibold text-surface-500">
                                <span>{applicant.position_title}</span>
                                <span className="w-1 h-1 bg-surface-200 rounded-full" />
                                <span>{applicant.department}</span>
                            </div>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-3 text-surface-400 hover:text-surface-900 transition-colors bg-surface-50 rounded-md">
                        <X size={24} />
                    </button>
                </div>

                {/* Progress Visualizer */}
                <div className="bg-surface-50/50 px-12 py-12 border-b border-surface-100">
                    <div className="relative">
                        {/* Connecting Line */}
                        <div className="absolute top-6 left-0 right-0 h-1 bg-surface-200" />
                        <div
                            className="absolute top-6 left-0 h-1 bg-primary-600 transition-all duration-700 ease-out"
                            style={{ width: `${(currentIdx / (stages.length - 1)) * 100}%` }}
                        />

                        {/* Stage Markers */}
                        <div className="relative flex justify-between">
                            {stages.map((stage, idx) => {
                                const isCompleted = idx < currentIdx;
                                const isCurrent = idx === currentIdx;
                                const isFinalFailed = idx === 4 && ['REJECTED', 'FAILED'].includes(applicant.current_status);

                                return (
                                    <div key={stage.id} className="flex flex-col items-center group">
                                        <div className={cn(
                                            "w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-500 relative z-10",
                                            isCompleted ? "bg-primary-600 border-white text-white shadow-lg" :
                                                isCurrent ? "bg-white border-primary-600 text-primary-600 ring-4 ring-primary-50" :
                                                    "bg-white border-surface-200 text-surface-300"
                                        )}>
                                            {isCompleted ? <Check size={24} strokeWidth={4} /> :
                                                (idx === 4 && isFinalFailed) ? <X size={24} strokeWidth={4} className="text-red-500" /> :
                                                    <stage.icon size={20} />}
                                        </div>
                                        <div className="mt-4 text-center">
                                            <p className={cn(
                                                "text-[10px] font-bold uppercase tracking-wider",
                                                (isCurrent || isCompleted) ? "text-surface-900" : "text-surface-400"
                                            )}>
                                                {stage.label}
                                            </p>
                                            {isCurrent && (
                                                <span className="text-[8px] font-bold text-[#0078d4] uppercase tracking-wider animate-pulse">In Progress</span>
                                            )}
                                            {idx === 4 && isFinalFailed && (
                                                <span className="text-[8px] font-bold text-red-500 uppercase tracking-wider">Rejected</span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Audit Content */}
                <div className="flex-1 overflow-y-auto p-12 bg-white custom-scrollbar">
                    <div className="grid grid-cols-12 gap-12">
                        {/* History Timeline */}
                        <div className="col-span-12 lg:col-span-7 space-y-8">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-bold text-surface-900 uppercase tracking-wider flex items-center gap-3">
                                    <Activity size={18} className="text-[#0078d4]" />
                                    Timeline
                                </h3>
                                <div className="flex items-center gap-3">
                                    <div className="px-3 py-1 bg-surface-50 border border-surface-100 rounded-sm text-[8px] font-bold text-surface-400 uppercase tracking-wider">
                                        {history.length} Events
                                    </div>
                                    <button
                                        onClick={() => setShowHistory(!showHistory)}
                                        className="p-1.5 hover:bg-surface-50 rounded-sm text-surface-400 hover:text-surface-900 transition-all border border-transparent hover:border-surface-100"
                                        title={showHistory ? "Hide History" : "Show History"}
                                    >
                                        {showHistory ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </button>
                                </div>
                            </div>

                            <AnimatePresence>
                                {showHistory && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                                        className="overflow-hidden"
                                    >
                                        {loading ? (
                                            <div className="space-y-4">
                                                {[1, 2, 3].map(i => (
                                                    <div key={i} className="h-24 bg-surface-50 animate-pulse rounded-sm" />
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="space-y-4 relative before:absolute before:left-6 before:top-4 before:bottom-4 before:w-px before:bg-surface-100">
                                                {history.map((entry) => (
                                                    <div key={entry.id} className="relative pl-14 group">
                                                        <div className="absolute left-4 top-1.5 w-4 h-4 bg-white border-2 border-primary-600 rounded-full z-10 group-hover:scale-125 transition-transform" />
                                                        <div className="bg-white border border-surface-200 p-6 rounded-sm shadow-sm hover:border-primary-200 transition-all">
                                                            <div className="flex items-center justify-between mb-3">
                                                                <span className="text-[10px] font-bold text-[#0078d4] uppercase tracking-wider">
                                                                    Phase: {entry.to_status.replace(/_/g, ' ')}
                                                                </span>
                                                                <span className="text-[9px] font-bold text-surface-300 uppercase tracking-tight">
                                                                    {timeAgo(entry.changed_at)}
                                                                </span>
                                                            </div>
                                                            <p className="text-xs font-semibold text-surface-900 leading-relaxed">
                                                                Status changed from <span className="text-surface-400">{entry.from_status.replace(/_/g, ' ')}</span> to <span className="text-[#0078d4]">{entry.to_status.replace(/_/g, ' ')}</span>.
                                                            </p>
                                                            {entry.changed_by && (
                                                                <div className="mt-4 pt-4 border-t border-surface-50 flex items-center gap-2">
                                                                    <div className="w-5 h-5 bg-surface-100 rounded-full flex items-center justify-center text-[8px] font-bold text-surface-500">
                                                                        {entry.changed_by?.charAt(0) || '?'}
                                                                    </div>
                                                                    <span className="text-[9px] font-bold text-surface-400 uppercase tracking-wider">Updated by {entry.changed_by || 'System'}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Profile Summary Sidebar */}
                        <div className="col-span-12 lg:col-span-5 space-y-6">
                            <div className="bg-surface-950 p-8 rounded-md text-white shadow-xl relative overflow-hidden group">
                                <div className="absolute right-[-10%] bottom-[-10%] opacity-10 group-hover:scale-110 transition-transform duration-700">
                                    <Shield size={160} className="rotate-12" />
                                </div>
                                <h4 className="text-[10px] font-bold text-primary-400 uppercase tracking-widest mb-8">Applicant Summary</h4>

                                <div className="space-y-6 relative z-10">
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold text-surface-500 uppercase tracking-widest">Current Status</p>
                                        <p className="text-lg font-bold tracking-tight uppercase whitespace-nowrap">{applicant.current_status.replace(/_/g, ' ')}</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold text-surface-500 uppercase tracking-widest">Application ID</p>
                                        <p className="text-xs font-bold font-mono text-primary-200">#{applicant.id.toUpperCase()}</p>
                                    </div>
                                    <div className="pt-6 border-t border-white/10 grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <p className="text-[8px] font-bold text-surface-500 uppercase tracking-widest">Applied On</p>
                                            <p className="text-[10px] font-semibold">{formatDateTime(applicant.applied_at || applicant.created_at)}</p>
                                        </div>
                                        <div className="space-y-1 text-right">
                                            <p className="text-[8px] font-bold text-surface-500 uppercase tracking-widest">Score</p>
                                            <p className="text-[10px] font-semibold">{applicant.assessment_score ? `${applicant.assessment_score}%` : '—'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-8 bg-surface-50 border border-surface-200 rounded-sm space-y-6">
                                <h4 className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-4 italic">Security Information</h4>
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white rounded-sm border border-surface-200 text-surface-400"><MapPin size={14} /></div>
                                        <div className="flex-1">
                                            <p className="text-[8px] font-black text-surface-300 uppercase tracking-[0.2em] mb-0.5">Location</p>
                                            <p className="text-[10px] font-bold text-surface-700 uppercase">{applicant.pis?.nationality || 'Remote Cluster'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-white rounded-sm border border-surface-200 text-surface-400"><Info size={14} /></div>
                                        <div className="flex-1">
                                            <p className="text-[8px] font-black text-surface-300 uppercase tracking-[0.2em] mb-0.5">Verification</p>
                                            <p className="text-[10px] font-bold text-emerald-600 uppercase italic">Identity Synchronized</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Section */}
                <div className="px-10 py-6 border-t border-surface-100 bg-surface-50 flex items-center justify-between">
                    <p className="text-[9px] font-semibold text-surface-400 uppercase tracking-widest">RecruitMS v1.0</p>
                    <button
                        onClick={onClose}
                        className="px-8 py-3 bg-white border border-surface-200 text-surface-900 text-[10px] font-bold uppercase tracking-wider shadow-sm hover:bg-surface-100 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </motion.div>
        </div>,
        document.body
    );
}
