import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, ChevronRight, CheckCircle2, Users, LayoutGrid, Search, Filter,
    List, Loader2
} from 'lucide-react';
import { cn, timeAgo, formatQueueNumber } from '@/utils/formatters';
import { useNotificationStore } from '@/store/notificationStore';
import { useToast } from '@/components/common/Toast';
import { useQueueStore } from '@/store/queueStore';
import { useAuthStore } from '@/store/authStore';
import { useLoading } from '@/components/common/GlobalLoading';
import { ApplicationService } from '@/services/ApplicationService';
import { PositionService } from '@/services/PositionService';
import { DetailModalPortal } from '@/components/common/DetailModalPortal';
import { ApplicantCard } from '@/components/features/ApplicantManagement/ApplicantCard';
import { ApplicantRow } from '@/components/features/ApplicantManagement/ApplicantRow';
import { QueuePromptModal } from '@/components/features/ApplicantManagement/QueuePromptModal';

type Tab = 'applicants' | 'requests';

export function ApplicantManagement({ initialTab }: { initialTab?: Tab }) {
    const { '*': splat } = useParams();
    const navigate = useNavigate();
    const urlApplicantId = splat?.replace(/^\//, '');
    const { user } = useAuthStore();
    const [activeTab, setActiveTab] = useState<Tab>(initialTab || 'applicants');
    const { withLoading } = useLoading();
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [selectedApplicant, setSelectedApplicant] = useState<any>(null);
    // Queue candidate prompt state
    const [showQueuePrompt, setShowQueuePrompt] = useState<{ id: string; name: string; applicantUserId: string; queueType: 'INITIAL' | 'FINAL' } | null>(null);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [assessmentScore, setAssessmentScore] = useState<string>('');
    const [modalTab, setModalTab] = useState<'application' | 'initial' | 'assessment' | 'final' | 'verdict'>('application');
    const [finalInterviewNotes, setFinalInterviewNotes] = useState('');
    const [requestProcessingId, setRequestProcessingId] = useState<string | null>(null);
    const handleSetModalTab = (tab: string) => {
        setModalTab(tab as any);
    };

    const handleRequestDecision = async (app: any, action: 'approve' | 'reject') => {
        await withLoading(async () => {
            setRequestProcessingId(app.id);
            try {
                await ApplicationService.updateStatus({
                    id: app.id,
                    fromStatus: app.current_status,
                    toStatus: action === 'approve' ? 'INITIAL_INTERVIEW' : 'FAILED',
                    changedByName: 'Sarah Johnson'
                });

                if (action === 'approve' && app.position_id) {
                    await PositionService.incrementHiredCount(app.position_id);
                }

                addNotification({
                    user_id: user?.id || 'unknown',
                    type: 'status_change',
                    title: action === 'approve' ? 'Request Approved' : 'Request Declined',
                    message: `${app.applicant_name} has been ${action === 'approve' ? 'approved' : 'declined'}.`,
                });

                toast.success(
                    action === 'approve' ? 'Approved' : 'Declined',
                    `${app.applicant_name} has been ${action === 'approve' ? 'approved' : 'declined'}.`
                );
                setRefreshKey(k => k + 1);
            } catch (e) {
                console.error(e);
                toast.error('Error', `Failed to ${action} applicant.`);
                throw e;
            } finally {
                setRequestProcessingId(null);
            }
        }, action === 'approve' ? 'Approving applicant...' : 'Declining applicant...');
    };

    // Calculate stage positions for gating
    const stagePositions = {
        'application': 0,
        'initial': 1,
        'assessment': 2,
        'final': 3,
        'verdict': 4
    };

    const getApplicantStatusPosition = (status: string) => {
        const positions: Record<string, number> = {
            'APPLIED': 0,
            'INITIAL_INTERVIEW': 1,
            'QUEUE_ASSIGNED': 1,
            'ASSESSMENT': 2,
            'FINAL_INTERVIEW': 3,
            'PASSED': 4,
            'HIRED': 4,
            'REJECTED': 4
        };
        return positions[status] ?? 0;
    };

    const { addNotification } = useNotificationStore();
    const { assignQueueNumber } = useQueueStore();
    const toast = useToast();

    const [remoteApplications, setRemoteApplications] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    
    // Optimized application loading with immediate UI feedback
    useEffect(() => {
        let mounted = true;
        
        const loadApplications = async () => {
            // Show loading state only for initial load
            if (remoteApplications.length === 0) {
                setIsLoading(true);
            } else {
                setIsRefreshing(true);
            }
            
            try {
                console.log('[ApplicantManagement] Loading applications...');
                
                // Simplified data loading
                const apps = await ApplicationService.getAll();
                
                console.log('[ApplicantManagement] Loaded applications:', Array.isArray(apps) ? apps.length : 0);
                console.log('[ApplicantManagement] Sample data:', apps?.slice(0, 2));
                
                if (mounted) {
                    setRemoteApplications(apps || []);
                    console.log('[ApplicantManagement] Set remoteApplications with', (apps || []).length, 'items');
                }
            } catch (err: any) {
                console.error('[ApplicantManagement] Failed to load applications:', err);
                
                // Log specific error details
                if (err?.message) {
                    console.error('[ApplicantManagement] Error message:', err.message);
                }
                if (err?.code) {
                    console.error('[ApplicantManagement] Error code:', err.code);
                }
                
                if (mounted) {
                    setRemoteApplications([]);
                }
            } finally {
                if (mounted) {
                    setIsLoading(false);
                    setIsRefreshing(false);
                }
            }
        };
        
        loadApplications();
        return () => { mounted = false; };
    }, [refreshKey]);

    // Handle initial applicant selection from URL
    useEffect(() => {
        if (urlApplicantId && remoteApplications.length > 0) {
            const applicant = remoteApplications.find((a: any) => a.id === urlApplicantId);
            if (applicant) {
                handleAction(applicant.id, applicant.applicant_name, 'view');
            }
        }
    }, [urlApplicantId, remoteApplications.length]); // Use length to avoid re-triggering if only data updates but not the list itself
    const applications = useMemo(() => {
        const apps = remoteApplications.filter((a: any) => a.current_status !== 'APPLIED');
        console.log('[ApplicantManagement] Applications (non-APPLIED):', apps.length);
        return apps;
    }, [remoteApplications]);
    
    const requests = useMemo(() => {
        const reqs = remoteApplications.filter((a: any) => a.current_status === 'APPLIED');
        console.log('[ApplicantManagement] Requests (APPLIED):', reqs.length);
        return reqs;
    }, [remoteApplications]);

    const filteredList = useMemo(() => {
        let list = applications;
        if (activeTab === 'requests') list = requests;

        console.log('[ApplicantManagement] Filter list start:', list.length, 'activeTab:', activeTab);

        if (statusFilter !== 'ALL') {
            list = list.filter((a: any) => {
                if (statusFilter === 'INITIAL_INTERVIEW') return ['INITIAL_INTERVIEW', 'QUEUE_ASSIGNED'].includes(a.current_status);
                if (statusFilter === 'FINAL_INTERVIEW') return ['FINAL_INTERVIEW'].includes(a.current_status);
                return a.current_status === statusFilter;
            });
            console.log('[ApplicantManagement] After status filter:', list.length);
        }

        const q = searchQuery.toLowerCase();
        if (q) {
            list = list.filter((a: any) =>
                a.applicant_name.toLowerCase().includes(q) ||
                a.applicant_email.toLowerCase().includes(q) ||
                (a.position_title || '').toLowerCase().includes(q) ||
                (a.department || '').toLowerCase().includes(q)
            );
            console.log('[ApplicantManagement] After search filter:', list.length);
        }
        
        console.log('[ApplicantManagement] Final filtered list:', list.length);
        return list;
    }, [activeTab, applications, requests, searchQuery, statusFilter]);

    const handleDelete = async (applicantId: string, name: string) => {
        if (!confirm(`Are you sure you want to delete the record for ${name}? This action cannot be undone.`)) return;

        await withLoading(async () => {
            try {
                await ApplicationService.delete(applicantId);
                toast.success('Deleted', `Record for ${name} has been removed.`);
                setRefreshKey(k => k + 1);
                if (selectedApplicant?.id === applicantId) setSelectedApplicant(null);
            } catch (e) {
                console.error(e);
                toast.error('Delete Error', 'Failed to remove applicant record.');
                throw e;
            }
        }, 'Deleting applicant data...');
    };

    const handleAction = async (applicantId: string, name: string, action: 'approve' | 'reject' | 'view' | 'delete') => {
        if (action === 'delete') {
            handleDelete(applicantId, name);
            return;
        }
        if (action === 'view') {
            const applicant = remoteApplications.find((a: any) => a.id === applicantId);
            setSelectedApplicant(applicant);

            // Logic to set the current tab based on the applicant's status
            if (applicant) {
                const statusToTab: Record<string, any> = {
                    'APPLIED': 'application',
                    'INITIAL_INTERVIEW': 'initial',
                    'QUEUE_ASSIGNED': 'initial',
                    'ASSESSMENT': 'assessment',
                    'FINAL_INTERVIEW': 'final',
                    'PASSED': 'verdict',
                    'HIRED': 'verdict',
                    'REJECTED': 'verdict'
                };
                const nextTab = activeTab === 'requests' ? 'application' : (statusToTab[applicant.current_status] || 'application');
                setModalTab(nextTab);

                // Initialize state from applicant record for persistence
                setAssessmentScore(applicant.assessment_score?.toString() || '');
                setFinalInterviewNotes(applicant.final_interview_notes || '');
            }

            addNotification({
                user_id: user?.id || 'unknown',
                type: 'status_change',
                title: 'Viewing Profile',
                message: `Viewing ${name}'s detailed profile.`,
            });
            return;
        }

        const newStatus = action === 'approve' ? 'INITIAL_INTERVIEW' : 'REJECTED';
        await withLoading(async () => {
            try {
                await ApplicationService.updateStatus({
                    id: applicantId,
                    fromStatus: selectedApplicant?.current_status,
                    toStatus: newStatus as any,
                    changedByName: 'Sarah Johnson'
                });

                // Increment hiring progress count for the position when approving
                if (action === 'approve' && selectedApplicant?.position_id) {
                    await PositionService.incrementHiredCount(selectedApplicant.position_id);
                }

                // Update local state for immediate feedback
                if (selectedApplicant && selectedApplicant.id === applicantId) {
                    setSelectedApplicant({ ...selectedApplicant, current_status: newStatus });
                }
                addNotification({
                    user_id: user?.id || 'unknown',
                    type: 'status_change',
                    title: 'Status Updated',
                    message: `Applicant ${name} has been ${action}ed.`,
                });
                toast.success('Action Executed', `${name} has been ${action}ed successfully.`);
                setRefreshKey(k => k + 1);
            } catch (e) {
                console.error(e);
                toast.error('Error', `Failed to ${action} candidate.`);
                throw e;
            }
        }, action === 'approve' ? 'Approving candidate...' : 'Rejecting candidate...');
    };

    const handlePromote = async (app: any, result: 'pass' | 'fail' = 'pass') => {
        await withLoading(async () => {
            if (result === 'fail') {
                try {
                    await ApplicationService.updateStatus({
                        id: app.id,
                        fromStatus: app.current_status,
                        toStatus: 'REJECTED',
                        changedByName: 'Sarah Johnson'
                    });
                    setSelectedApplicant({ ...app, current_status: 'REJECTED' });
                } catch (e) {
                    console.error(e);
                }
                addNotification({
                    user_id: user?.id || 'unknown',
                    type: 'status_change',
                    title: 'Decision Recorded',
                    message: `${app.applicant_name} marked as REJECTED.`,
                });
                toast.error('Rejected', 'Candidate has been marked as REJECTED.');
                setRefreshKey(k => k + 1);
                setModalTab('verdict');
                return;
            }

            const stageMap: Record<string, string> = {
                'APPLIED': 'INITIAL_INTERVIEW',
                'INITIAL_INTERVIEW': 'ASSESSMENT',
                'QUEUE_ASSIGNED': 'ASSESSMENT',
                'ASSESSMENT': 'FINAL_INTERVIEW',
                'FINAL_INTERVIEW': 'FINAL_INTERVIEW'  // ✅ FIXED: Stay in final interview, don't auto-pass
            };

            const nextTabMap: Record<string, any> = {
                'INITIAL_INTERVIEW': 'initial',
                'ASSESSMENT': 'assessment',
                'FINAL_INTERVIEW': 'final',
                'PASSED': 'verdict'
            };

            const nextStatus = stageMap[app.current_status];
            if (!nextStatus) return;
            try {
                const patch: any = {};
                if (app.current_status === 'FINAL_INTERVIEW') patch.final_interview_notes = finalInterviewNotes;

                await ApplicationService.updateStatus({
                    id: app.id,
                    fromStatus: app.current_status,
                    toStatus: nextStatus as any,
                    changedByName: 'Sarah Johnson',
                    patch
                });

                setSelectedApplicant({ ...app, current_status: nextStatus });
                addNotification({
                    user_id: user?.id || 'unknown',
                    type: 'status_change',
                    title: 'Promotion Confirmed',
                    message: `${app.applicant_name} moved to ${nextStatus}.`,
                });
                toast.success('Promoted', `${app.applicant_name} moved to ${nextStatus}.`);
                setRefreshKey(k => k + 1);
                setModalTab(nextTabMap[nextStatus] || 'application');
            } catch (e) {
                console.error(e);
                toast.error('Error', 'Failed to promote candidate.');
                throw e;
            }
        }, 'Promoting candidate...');
    };

    const handleGiveGrade = async (app: any) => {
        if (!assessmentScore) {
            toast.error('Validation Error', 'Please input a score before posting the decision.');
            return;
        }

        await withLoading(async () => {
            const scoreNum = Number(assessmentScore);

            try {
                await ApplicationService.updateStatus({
                    id: app.id,
                    fromStatus: app.current_status,
                    toStatus: 'FINAL_INTERVIEW',
                    changedByName: 'Sarah Johnson',
                    reason: `Scored ${assessmentScore}%`,
                    patch: { assessment_score: scoreNum }
                });
                setSelectedApplicant({ ...app, assessment_score: scoreNum, current_status: 'FINAL_INTERVIEW' });
            } catch (e) {
                console.error(e);
            }
            addNotification({
                user_id: user?.id || 'unknown',
                type: 'status_change',
                title: 'Assessment Posted',
                message: `${app.applicant_name} scored ${assessmentScore}% and moved to Final Interview.`,
            });
            toast.success('Results Posted', `Score of ${assessmentScore}% recorded.`);
            setRefreshKey(k => k + 1);
            // Don't reset assessmentScore immediately to allow seeing it if they stay on tab (though tab switches)
            setModalTab('final');
        }, 'Posting Assessment Results...');
    };

    const handleQueue = (id: string, name: string, applicantUserId: string, queueType: 'INITIAL' | 'FINAL' = 'INITIAL') => {
        setShowQueuePrompt({ id, name, applicantUserId, queueType });
    };

    const handleQueueForApplicant = (applicant: any) => {
        handleQueue(applicant.id, applicant.applicant_name, applicant.user_id, 'INITIAL');
    };

    const confirmQueue = async () => {
        if (!showQueuePrompt) return;

        await withLoading(async () => {
            try {
                const { queueNumber, error } = await assignQueueNumber(
                    showQueuePrompt.id,
                    showQueuePrompt.name,
                    '', // Always avoid room requirement for initial queueing
                    'Waiting List',
                    user?.id || 'unknown',
                    showQueuePrompt.applicantUserId,
                    showQueuePrompt.queueType
                );

                if (error) {
                    toast.error('Queue Error', error);
                    return;
                }

                addNotification({
                    user_id: user?.id || 'unknown',
                    type: 'status_change',
                    title: 'Candidate Queued',
                    message: `${showQueuePrompt.name} has been assigned queue #${formatQueueNumber(queueNumber || 0)}.`,
                });
                toast.success('Queued', `${showQueuePrompt.name} assigned ${formatQueueNumber(queueNumber || 0)}.`);
                setShowQueuePrompt(null);
                setRefreshKey(k => k + 1);
                if (selectedApplicant && selectedApplicant.id === showQueuePrompt.id) {
                    setSelectedApplicant({
                        ...selectedApplicant,
                        current_status: 'QUEUE_ASSIGNED',
                        queue_number: queueNumber,
                        queue_type: showQueuePrompt.queueType,
                        assigned_interview_room_id: '',
                        assigned_interview_room_name: 'Waiting List',
                        updated_at: new Date().toISOString()
                    });
                }
            } catch (e) {
                console.error(e);
                toast.error('Error', 'Failed to queue candidate.');
                throw e;
            }
        }, 'Queueing candidate...');
    };


    return (
        <>
            <div className="p-8 w-full space-y-6 animate-fade-in">
                {/* Page Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-surface-200 pb-6">
                    <div className="space-y-2">
                        <h1 className="text-2xl font-bold text-surface-900 tracking-tight">
                            Applicant Management
                        </h1>
                        <p className="text-surface-500 font-medium text-sm leading-relaxed max-w-2xl">
                            Monitor and manage candidates through the recruitment pipeline.
                        </p>
                    </div>

                    <div className="flex bg-surface-50 p-1 rounded-sm border border-surface-200 shadow-sm overflow-x-auto">
                        <>
                                <motion.button
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setActiveTab('applicants')}
                                    className={cn(
                                        "px-6 py-2 rounded-sm text-[11px] font-bold transition-all uppercase tracking-wider whitespace-nowrap",
                                        activeTab === 'applicants' ? "bg-[#0078d4] text-white shadow-sm" : "text-surface-600 hover:text-surface-900"
                                    )}
                                >
                                    Applicants
                                </motion.button>
                                <motion.button
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setActiveTab('requests')}
                                    className={cn(
                                        "px-6 py-2 rounded-sm text-[11px] font-bold transition-all uppercase tracking-wider flex items-center gap-3 whitespace-nowrap",
                                        activeTab === 'requests' ? "bg-[#0078d4] text-white shadow-sm" : "text-surface-600 hover:text-surface-900"
                                    )}
                                >
                                    Requests
                                    {requests.length > 0 && (
                                        <span className={cn(
                                            "text-[10px] px-2 py-0.5 rounded-sm font-bold",
                                            activeTab === 'requests' ? "bg-white text-[#0078d4]" : "bg-primary-600 text-white"
                                        )}>
                                            {requests.length}
                                        </span>
                                    )}
                                </motion.button>
                            </>
                    </div>
                </div>

                {/* Content Area */}
                <div className="space-y-6">
                    {/* Filters Bar */}
                    <div className="flex flex-col md:flex-row gap-4 items-center">
                        <div className="relative flex-1 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 group-hover:text-[#0078d4] transition-colors" size={16} />
                            <input
                                type="text"
                                placeholder="Search candidates or positions..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-6 py-3 bg-white border border-surface-200 rounded-md font-medium text-sm focus:border-[#0078d4] transition-all shadow-sm"
                                disabled={isLoading}
                            />
                        </div>

                        <div className="flex gap-3">
                            <div className="bg-surface-50 p-1 rounded-sm border border-surface-200 flex shadow-sm">
                                <button
                                    onClick={() => setViewMode('grid')}
                                    className={cn(
                                        "p-2.5 rounded-sm transition-all shadow-sm",
                                        viewMode === 'grid' ? "bg-white text-primary-600 ring-1 ring-surface-200" : "text-surface-400 hover:text-surface-600"
                                    )}
                                    disabled={isLoading}
                                >
                                    <LayoutGrid size={18} />
                                </button>
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={cn(
                                        "p-2.5 rounded-sm transition-all shadow-sm",
                                        viewMode === 'list' ? "bg-white text-primary-600 ring-1 ring-surface-200" : "text-surface-400 hover:text-surface-600"
                                    )}
                                    disabled={isLoading}
                                >
                                    <List size={18} />
                                </button>
                            </div>

                            <div className="relative group">
                                <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" size={16} />
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="pl-11 pr-10 py-3 bg-white border border-surface-200 rounded-md text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-[#0078d4] shadow-sm appearance-none cursor-pointer disabled:opacity-50"
                                    disabled={isLoading}
                                >
                                    <option value="ALL">All Statuses</option>
                                    <option value="APPLIED">Applied</option>
                                    <option value="INITIAL_INTERVIEW">In Interview</option>
                                    <option value="ASSESSMENT">Assessment</option>
                                    <option value="FINAL_INTERVIEW">Final Interview</option>
                                    <option value="PASSED">Approved</option>
                                    <option value="FAILED">Rejected</option>
                                </select>
                                <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 rotate-90" size={14} />
                            </div>
                        </div>
                    </div>

                    {/* Content Area with Loading States */}
                    {isLoading && (
                        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                            <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                            <p className="text-[10px] font-black text-surface-400 uppercase tracking-[0.3em] animate-pulse italic">
                                Loading Applications...
                            </p>
                        </div>
                    )}
                    
                    {!isLoading && filteredList.length > 0 && (
                        <div className="relative">
                            {isRefreshing && (
                                <div className="absolute top-2 right-2 z-10 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-sm shadow-sm border border-surface-200">
                                    <div className="flex items-center gap-2">
                                        <Loader2 className="w-3 h-3 text-primary-600 animate-spin" />
                                        <span className="text-[9px] font-medium text-surface-600">Updating...</span>
                                    </div>
                                </div>
                            )}
                            {activeTab === 'applicants' ? (
                                viewMode === 'grid' ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                        <AnimatePresence mode="popLayout">
                                            {filteredList.map((applicant) => (
                                                <ApplicantCard
                                                    key={applicant.id}
                                                    applicant={applicant}
                                                    onAction={handleAction as any}
                                                />
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                ) : (
                                    <div className="bg-white border border-surface-200 rounded-sm overflow-hidden shadow-sm">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-surface-50 border-b border-surface-200">
                                                    <th className="px-6 py-3.5 text-[11px] font-bold text-surface-500 uppercase tracking-wider">Candidate</th>
                                                    <th className="px-6 py-3.5 text-[11px] font-bold text-surface-500 uppercase tracking-wider">Position</th>
                                                    <th className="px-6 py-3.5 text-[11px] font-bold text-surface-500 uppercase tracking-wider">Status</th>
                                                    <th className="px-6 py-3.5 text-[11px] font-bold text-surface-500 uppercase tracking-wider">Date</th>
                                                    <th className="px-6 py-3.5 text-[11px] font-bold text-surface-500 uppercase tracking-wider text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredList.map((applicant) => (
                                                    <ApplicantRow
                                                        key={applicant.id}
                                                        applicant={applicant}
                                                        onAction={handleAction as any}
                                                    />
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )
                            ) : (
                                <div className="space-y-4">
                                    {filteredList.map((app) => (
                                        <div key={app.id} className="bg-white border border-surface-200 rounded-sm p-5 flex flex-col lg:flex-row lg:items-center gap-5 shadow-sm">
                                            <div className="flex items-center gap-4 flex-1">
                                                <div className="w-12 h-12 bg-surface-50 border border-surface-200 rounded-sm flex items-center justify-center font-bold text-primary-600 uppercase">
                                                    {app.applicant_name?.charAt(0) || '?'}
                                                </div>
                                                <div>
                                                    <h3 className="text-sm font-bold text-surface-900">
                                                        {app.applicant_name}
                                                    </h3>
                                                    <p className="text-xs text-surface-500">{app.applicant_email}</p>
                                                    <div className="flex flex-wrap gap-3 mt-3 text-[11px] font-semibold text-surface-500 uppercase tracking-widest">
                                                        <span>{app.position_title || '—'}</span>
                                                        <span className="text-surface-400">
                                                            Applied {timeAgo(app.applied_at)}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                                <button
                                                    onClick={() => handleAction(app.id, app.applicant_name, 'view')}
                                                    className="px-4 py-2 text-[11px] font-bold uppercase tracking-widest border border-surface-300 rounded-sm text-surface-600 hover:text-primary-600 transition-colors"
                                                >
                                                    View
                                                </button>
                                                <button
                                                    onClick={() => handleRequestDecision(app, 'approve')}
                                                    disabled={requestProcessingId === app.id}
                                                    className="px-5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-sm text-[11px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                                                >
                                                    {requestProcessingId === app.id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() => handleRequestDecision(app, 'reject')}
                                                    disabled={requestProcessingId === app.id}
                                                    className="px-5 py-2 bg-red-50 border border-red-200 text-red-700 hover:bg-red-600 hover:text-white rounded-sm text-[11px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                                                >
                                                    {requestProcessingId === app.id ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
                                                    Decline
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    
                    {!isLoading && filteredList.length === 0 && (
                        <div className="py-24 text-center bg-white border border-dashed border-surface-300 rounded-md shadow-sm">
                            <Users size={48} className="text-surface-200 mx-auto mb-4" />
                            <h3 className="text-sm font-bold text-surface-900 uppercase tracking-wider">{activeTab === 'requests' ? 'No pending requests' : 'No matching records'}</h3>
                            <p className="text-xs text-surface-400 font-medium mt-2">
                                {activeTab === 'requests' ? 'All submissions have been processed.' : 'Adjust your search or filter criteria.'}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {selectedApplicant && (
                    <DetailModalPortal
                        applicant={selectedApplicant}
                        onClose={() => {
                            setSelectedApplicant(null);
                            if (urlApplicantId) navigate('/recruiter/applicants');
                        }}
                        modalTab={modalTab}
                        setModalTab={handleSetModalTab}
                        getApplicantStatusPosition={getApplicantStatusPosition}
                        stagePositions={stagePositions}
                        handlePromote={handlePromote}
                        handleGiveGrade={handleGiveGrade}
                        assessmentScore={assessmentScore}
                        setAssessmentScore={setAssessmentScore}
                        finalInterviewNotes={finalInterviewNotes}
                        setFinalInterviewNotes={setFinalInterviewNotes}
                        handleQueue={handleQueueForApplicant}
                        showApplicationOnly={activeTab === 'requests'}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showQueuePrompt && (
                    <QueuePromptModal
                        showQueuePrompt={showQueuePrompt}
                        setShowQueuePrompt={setShowQueuePrompt}
                        confirmQueue={confirmQueue}
                    />
                )}
            </AnimatePresence>
        </>
    );
}



