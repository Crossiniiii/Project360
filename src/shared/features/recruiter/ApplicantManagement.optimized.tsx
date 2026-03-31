import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ChevronRight, Users, LayoutGrid, Search, Filter, MoreVertical,
    UserPlus, Calendar, Clock3, Building2, MapPin
} from 'lucide-react';
import { cn, formatQueueNumber } from '@/utils/formatters';
import { useNotificationStore } from '@/store/notificationStore';
import { useToast } from '@/components/common/Toast';
import { useQueueStore } from '@/store/queueStore';
import { useRoomStore } from '@/store/roomStore';
import { useLoading } from '@/components/common/GlobalLoading';
import { ApplicationService } from '@/services/ApplicationService';
import { PositionService } from '@/services/PositionService';
import { DetailModalPortal } from '@/components/common/DetailModalPortal';
import { ApplicantCard } from '@/components/features/ApplicantManagement/ApplicantCard';
import { ApplicantRow } from '@/components/features/ApplicantManagement/ApplicantRow';
import { QueuePromptModal } from '@/components/features/ApplicantManagement/QueuePromptModal';

type Tab = 'applicants' | 'requests';
type ViewMode = 'grid' | 'list';

interface QueuePrompt {
    id: string;
    name: string;
    applicantUserId: string;
    queueType: 'INITIAL' | 'FINAL';
}

export function OptimizedApplicantManagement({ 
    initialTab = 'applicants', 
    mode = 'full' 
}: { 
    initialTab?: Tab; 
    mode?: 'full' | 'tracking' 
}) {
    const { '*': splat } = useParams();
    const navigate = useNavigate();
    const urlApplicantId = splat?.replace(/^\//, '');
    
    // State management
    const [activeTab, setActiveTab] = useState<Tab>(initialTab);
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [searchQuery, setSearchQuery] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [selectedApplicant, setSelectedApplicant] = useState<any>(null);
    const [modalTab, setModalTab] = useState('application');
    const [showQueuePrompt, setShowQueuePrompt] = useState<QueuePrompt | null>(null);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [assessmentScore, setAssessmentScore] = useState('');
    const [finalInterviewNotes, setFinalInterviewNotes] = useState('');

    // Services and stores
    const { withLoading } = useLoading();
    const { assignQueueNumber } = useQueueStore();
    const { rooms, loadRooms } = useRoomStore();
    const { addNotification } = useNotificationStore();
    const toast = useToast();

    // Data state
    const [applications, setApplications] = useState<any[]>([]);
    const [positions, setPositions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    // Memoized calculations
    const filteredApplications = useMemo(() => {
        let filtered = applications;

        // Apply search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(app => 
                app.applicant_name?.toLowerCase().includes(query) ||
                app.applicant_email?.toLowerCase().includes(query) ||
                app.position_title?.toLowerCase().includes(query)
            );
        }

        // Apply status filter
        if (statusFilter !== 'ALL') {
            filtered = filtered.filter((app: any) => {
                if (statusFilter === 'INITIAL_INTERVIEW') {
                    return ['INITIAL_INTERVIEW', 'QUEUE_ASSIGNED'].includes(app.current_status);
                }
                return app.current_status === statusFilter;
            });
        }

        return filtered;
    }, [applications, searchQuery, statusFilter]);

    const stats = useMemo(() => ({
        total: applications.length,
        applied: applications.filter(a => a.current_status === 'APPLIED').length,
        initial: applications.filter(a => ['INITIAL_INTERVIEW', 'QUEUE_ASSIGNED'].includes(a.current_status)).length,
        assessment: applications.filter(a => a.current_status === 'ASSESSMENT').length,
        final: applications.filter(a => a.current_status === 'FINAL_INTERVIEW').length,
    }), [applications]);

    // Load data
    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [appsData, positionsData] = await Promise.all([
                ApplicationService.getAll(),
                PositionService.getAllOpen()
            ]);
            setApplications(appsData);
            setPositions(positionsData);
            await loadRooms();
        } catch (error) {
            console.error('Failed to load data:', error);
            toast.error('Error', 'Failed to load applications');
        } finally {
            setLoading(false);
        }
    }, [loadRooms, toast]);

    // Queue handlers
    const handleQueue = useCallback((id: string, name: string, applicantUserId: string, queueType: 'INITIAL' | 'FINAL' = 'INITIAL') => {
        setShowQueuePrompt({ id, name, applicantUserId, queueType });
    }, []);

    const confirmQueue = useCallback(async () => {
        if (!showQueuePrompt) return;

        await withLoading(async () => {
            try {
                const { queueNumber, error } = await assignQueueNumber(
                    showQueuePrompt.id,
                    showQueuePrompt.name,
                    '',
                    'Waiting List',
                    'recruit-1',
                    showQueuePrompt.applicantUserId,
                    showQueuePrompt.queueType
                );

                if (error) {
                    toast.error('Queue Error', error);
                    return;
                }

                addNotification({
                    user_id: 'recruit-1',
                    notification_type: 'status_change',
                    title: 'Candidate Queued',
                    message: `${showQueuePrompt.name} has been assigned queue #${formatQueueNumber(queueNumber || 0)}.`,
                });
                
                toast.success('Queued', `${showQueuePrompt.name} assigned ${formatQueueNumber(queueNumber || 0)}.`);
                setShowQueuePrompt(null);
                setRefreshKey(k => k + 1);
                
                // Update selected applicant if open
                if (selectedApplicant && selectedApplicant.id === showQueuePrompt.id) {
                    setSelectedApplicant(prev => ({
                        ...prev,
                        current_status: 'QUEUE_ASSIGNED',
                        queue_number: queueNumber,
                        queue_type: showQueuePrompt.queueType,
                        assigned_interview_room_id: '',
                        assigned_interview_room_name: 'Waiting List',
                        updated_at: new Date().toISOString()
                    }));
                }
            } catch (e) {
                console.error(e);
                toast.error('Error', 'Failed to queue candidate.');
                throw e;
            }
        }, 'Queueing candidate...');
    }, [showQueuePrompt, assignQueueNumber, addNotification, toast, selectedApplicant]);

    const handleQueueForApplicant = useCallback((applicant: any) => {
        handleQueue(applicant.id, applicant.applicant_name, applicant.user_id, 'INITIAL');
    }, [handleQueue]);

    // Modal handlers
    const handleSetModalTab = useCallback((tab: string) => {
        setModalTab(tab as any);
    }, []);

    // Effects
    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        if (urlApplicantId) {
            const applicant = applications.find(a => a.id === urlApplicantId);
            if (applicant) {
                setSelectedApplicant(applicant);
            }
        }
    }, [urlApplicantId, applications]);

    // Render helpers
    const renderApplicantGrid = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredApplications.map(applicant => (
                <ApplicantCard
                    key={applicant.id}
                    applicant={applicant}
                    onClick={() => setSelectedApplicant(applicant)}
                    onQueue={() => handleQueueForApplicant(applicant)}
                />
            ))}
        </div>
    );

    const renderApplicantList = () => (
        <div className="space-y-2">
            {filteredApplications.map(applicant => (
                <ApplicantRow
                    key={applicant.id}
                    applicant={applicant}
                    onClick={() => setSelectedApplicant(applicant)}
                    onQueue={() => handleQueueForApplicant(applicant)}
                />
            ))}
        </div>
    );

    if (mode === 'tracking' && selectedApplicant) {
        return (
            <div className="min-h-screen bg-surface-50 p-6">
                <DetailModalPortal
                    applicant={selectedApplicant}
                    onClose={() => navigate('/recruiter/applicants')}
                    modalTab={modalTab}
                    setModalTab={handleSetModalTab}
                    getApplicantStatusPosition={() => 0}
                    stagePositions={{}}
                    handlePromote={() => {}}
                    handleGiveGrade={() => {}}
                    assessmentScore={assessmentScore}
                    setAssessmentScore={setAssessmentScore}
                    finalInterviewNotes={finalInterviewNotes}
                    setFinalInterviewNotes={setFinalInterviewNotes}
                    handleQueue={handleQueueForApplicant}
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-surface-900 mb-2">Applicant Management</h1>
                <p className="text-surface-600">Manage and track applicant progress</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                <div className="bg-white p-4 rounded-lg border border-surface-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-surface-600">Total</p>
                            <p className="text-2xl font-bold text-surface-900">{stats.total}</p>
                        </div>
                        <Users className="text-surface-400" size={24} />
                    </div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-surface-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-surface-600">Applied</p>
                            <p className="text-2xl font-bold text-surface-900">{stats.applied}</p>
                        </div>
                        <Calendar className="text-surface-400" size={24} />
                    </div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-surface-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-surface-600">Initial</p>
                            <p className="text-2xl font-bold text-surface-900">{stats.initial}</p>
                        </div>
                        <Clock3 className="text-surface-400" size={24} />
                    </div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-surface-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-surface-600">Assessment</p>
                            <p className="text-2xl font-bold text-surface-900">{stats.assessment}</p>
                        </div>
                        <Building2 className="text-surface-400" size={24} />
                    </div>
                </div>
                <div className="bg-white p-4 rounded-lg border border-surface-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-surface-600">Final</p>
                            <p className="text-2xl font-bold text-surface-900">{stats.final}</p>
                        </div>
                        <MapPin className="text-surface-400" size={24} />
                    </div>
                </div>
            </div>

            {/* Filters and Controls */}
            <div className="bg-white p-4 rounded-lg border border-surface-200 mb-6">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="flex gap-2">
                        <button
                            onClick={() => setActiveTab('applicants')}
                            className={cn(
                                "px-4 py-2 rounded-lg font-medium transition-colors",
                                activeTab === 'applicants' 
                                    ? "bg-primary-600 text-white" 
                                    : "bg-surface-100 text-surface-600 hover:bg-surface-200"
                            )}
                        >
                            Applicants
                        </button>
                        <button
                            onClick={() => setActiveTab('requests')}
                            className={cn(
                                "px-4 py-2 rounded-lg font-medium transition-colors",
                                activeTab === 'requests' 
                                    ? "bg-primary-600 text-white" 
                                    : "bg-surface-100 text-surface-600 hover:bg-surface-200"
                            )}
                        >
                            Requests
                        </button>
                    </div>

                    <div className="flex gap-4 items-center">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-surface-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search applicants..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 pr-4 py-2 border border-surface-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="px-4 py-2 border border-surface-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                            <option value="ALL">All Status</option>
                            <option value="APPLIED">Applied</option>
                            <option value="INITIAL_INTERVIEW">Initial Interview</option>
                            <option value="ASSESSMENT">Assessment</option>
                            <option value="FINAL_INTERVIEW">Final Interview</option>
                            <option value="PASSED">Passed</option>
                        </select>

                        <div className="flex gap-2">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={cn(
                                    "p-2 rounded transition-colors",
                                    viewMode === 'grid' ? "bg-surface-200" : "hover:bg-surface-100"
                                )}
                            >
                                <LayoutGrid size={16} />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={cn(
                                    "p-2 rounded transition-colors",
                                    viewMode === 'list' ? "bg-surface-200" : "hover:bg-surface-100"
                                )}
                            >
                                <Filter size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Applicants List/Grid */}
            <div className="bg-white rounded-lg border border-surface-200 p-6">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                    </div>
                ) : filteredApplications.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-surface-500">No applicants found</p>
                    </div>
                ) : (
                    viewMode === 'grid' ? renderApplicantGrid() : renderApplicantList()
                )}
            </div>

            {/* Modals */}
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
                        getApplicantStatusPosition={() => 0}
                        stagePositions={{}}
                        handlePromote={() => {}}
                        handleGiveGrade={() => {}}
                        assessmentScore={assessmentScore}
                        setAssessmentScore={setAssessmentScore}
                        finalInterviewNotes={finalInterviewNotes}
                        setFinalInterviewNotes={setFinalInterviewNotes}
                        handleQueue={handleQueueForApplicant}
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
        </div>
    );
}
