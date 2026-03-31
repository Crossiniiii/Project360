import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { PositionService } from '@/shared/services/PositionService';
import { NotificationService } from '@/shared/services/NotificationService';
import { ConfirmDialog } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { formatDate } from '@/shared/utils/formatters';
import { Search, CheckCircle, XCircle, Eye, User, Briefcase, Calendar, Loader2 } from 'lucide-react';
import { Application } from '@/shared/types/application';
import { useAuthStore } from '@/shared/store/authStore';
import { motion, AnimatePresence } from 'framer-motion';

export function RecruiterRequests() {
    const navigate = useNavigate();
    const { user: recruiter } = useAuthStore();
    const { success, error: toastError } = useToast();
    const [search, setSearch] = useState('');
    const [rejectApp, setRejectApp] = useState<Application | null>(null);
    const [loading, setLoading] = useState(true);
    const [applications, setApplications] = useState<Application[]>([]);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const loadApplications = async () => {
        setLoading(true);
        try {
            const data = await ApplicationService.getAll();
            setApplications(data);
        } catch (err) {
            console.error("Failed to load applications:", err);
            toastError("Error", "Failed to load applicant requests.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadApplications();
    }, []);

    const pending = applications.filter(a =>
        ['APPLIED', 'QUEUE_ASSIGNED', 'INITIAL_INTERVIEW', 'ASSESSMENT'].includes(a.current_status) &&
        (!search || a.applicant_name.toLowerCase().includes(search.toLowerCase()) || a.position_title.toLowerCase().includes(search.toLowerCase()))
    );

    const handleApprove = async (app: Application) => {
        setProcessingId(app.id);
        try {
            await ApplicationService.updateStatus({
                id: app.id,
                fromStatus: 'APPLIED',
                toStatus: 'INITIAL_INTERVIEW',
                changedByName: recruiter?.full_name || 'Recruiter'
            });

            // Increment hiring progress count for the position
            await PositionService.incrementHiredCount(app.position_id);

            await NotificationService.create({
                user_id: app.applicant_id,
                type: 'status_change',
                title: 'Application Approved',
                message: `Your application for ${app.position_title} has been approved! Ready for assessment.`,
                is_read: false
            });

            success('Approved!', `${app.applicant_name}'s application moved to Assessment.`);
            await loadApplications();
        } catch (err) {
            console.error("Approval failed:", err);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async () => {
        if (!rejectApp) return;
        const app = rejectApp;
        setProcessingId(app.id);
        try {
            await ApplicationService.updateStatus({
                id: app.id,
                fromStatus: 'APPLIED',
                toStatus: 'FAILED',
                changedByName: recruiter?.full_name || 'Recruiter'
            });
            await NotificationService.create({
                user_id: app.applicant_id,
                type: 'status_change',
                title: 'Application Declined',
                message: `Your application for ${app.position_title} was not selected.`,
                is_read: false
            });

            success('Declined', 'Application has been declined and the applicant notified.');
            setRejectApp(null);
            await loadApplications();
        } catch (err) {
            console.error("Rejection failed:", err);
            toastError("Error", "Failed to reject application.");
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] animate-pulse italic">
                    Retrieving Dossiers...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Standardized Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-surface-200">
                <div>
                    <div className="flex items-center gap-2 text-primary-600 text-[10px] font-bold uppercase tracking-widest mb-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-600 animate-pulse" />
                        Inbound Processing
                    </div>
                    <h1 className="text-2xl font-bold text-surface-800 tracking-tight flex items-center gap-2">
                        <User size={24} className="text-primary-600" />
                        Applicant Review
                    </h1>
                    <p className="text-surface-500 text-xs mt-1 uppercase tracking-widest font-bold">Initial Screening Pipeline</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative group min-w-[280px]">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors" />
                        <input
                            type="text"
                            placeholder="System query for applicants..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 placeholder-surface-400 focus:outline-none focus:border-primary-600 transition-all font-medium"
                        />
                    </div>
                </div>
            </div>

            {pending.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white border border-dashed border-surface-300 rounded-sm text-center py-20 shadow-sm"
                >
                    <div className="w-16 h-16 bg-emerald-50 border border-emerald-100 rounded-sm flex items-center justify-center mx-auto mb-6">
                        <CheckCircle size={32} className="text-emerald-600 opacity-60" />
                    </div>
                    <h2 className="text-sm font-bold text-surface-800 uppercase tracking-tight mb-2">Protocol Complete</h2>
                    <p className="text-surface-400 max-w-sm mx-auto font-bold text-[10px] uppercase tracking-widest leading-relaxed">All applicant requests have been successfully processed through the pipeline.</p>
                </motion.div>
            ) : (
                <div className="grid gap-4">
                    <AnimatePresence mode="popLayout">
                        {pending.map((app, index) => (
                            <motion.div
                                key={app.id}
                                layout
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                transition={{ delay: index * 0.05 }}
                                className="group"
                            >
                                <div className="bg-white border border-surface-300 rounded-sm p-6 flex flex-col xl:flex-row xl:items-center gap-6 relative overflow-hidden transition-all hover:border-primary-400 shadow-sm">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-primary-600/0 group-hover:bg-primary-600 transition-all duration-300" />

                                    {/* Applicant Info */}
                                    <div className="flex items-center gap-5 flex-1 min-w-0">
                                        <div className="w-14 h-14 bg-primary-50 border border-primary-100 rounded-sm flex items-center justify-center shrink-0 relative group-hover:scale-105 transition-transform">
                                            <span className="text-xl font-bold text-primary-700 uppercase">{app.applicant_name.charAt(0)}</span>
                                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-sm flex items-center justify-center border border-surface-200 shadow-sm">
                                                <User size={10} className="text-primary-600" />
                                            </div>
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-bold text-surface-900 group-hover:text-primary-700 transition-colors uppercase tracking-tight leading-none truncate">
                                                {app.applicant_name}
                                            </h3>
                                            <p className="text-[10px] text-surface-500 font-bold uppercase tracking-widest mt-2 truncate">{app.applicant_email}</p>

                                            <div className="flex flex-wrap gap-3 mt-4">
                                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-surface-50 border border-surface-200">
                                                    <Briefcase size={12} className="text-primary-600" />
                                                    <span className="text-[9px] font-bold text-surface-700 uppercase tracking-widest">{app.position_title}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-surface-50 border border-surface-200">
                                                    <Calendar size={12} className="text-surface-400" />
                                                    <span className="text-[9px] font-bold text-surface-600 uppercase tracking-widest">{formatDate(app.applied_at)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-3 xl:ml-auto shrink-0 pt-4 xl:pt-0 border-t xl:border-t-0 border-surface-100">
                                        <button
                                            onClick={() => navigate(`/recruiter/applicants/${app.id}`)}
                                            className="px-4 py-2 text-[10px] font-bold text-surface-500 hover:text-primary-700 bg-white border border-surface-300 hover:border-primary-400 transition-all uppercase tracking-widest flex items-center gap-2 rounded-sm"
                                        >
                                            <Eye size={14} /> Profile
                                        </button>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleApprove(app)}
                                                disabled={!!processingId}
                                                className="px-6 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-all rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-sm flex items-center gap-2 disabled:opacity-50"
                                            >
                                                {processingId === app.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                                                APPROVE
                                            </button>
                                        <button
                                            onClick={() => setRejectApp(app)}
                                            disabled={!!processingId}
                                            className="px-6 py-2 bg-red-50 border border-red-200 text-red-700 hover:bg-red-600 hover:text-white transition-all rounded-sm text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 disabled:opacity-50"
                                        >
                                            {processingId === app.id ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                                            DECLINE
                                        </button>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            <ConfirmDialog
                open={!!rejectApp}
                onClose={() => { setRejectApp(null); }}
                onConfirm={handleReject}
                title="Decline Application"
                message={`Are you sure you want to decline ${rejectApp?.applicant_name}'s application for ${rejectApp?.position_title}? The applicant will be notified.`}
                confirmText="Decline Application"
            />
        </div>
    );
}

