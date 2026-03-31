import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, CheckCircle2, X, Target, Briefcase, GraduationCap, Award, Globe, Users, User, LayoutGrid, FileText, Download, ExternalLink, ChevronDown, MapPin, Phone, ClipboardCheck, Star, Clock3 } from 'lucide-react';
import { cn, formatDate } from '@/shared/utils/formatters';

export function DetailModalPortal({
    applicant, onClose, modalTab, setModalTab, getApplicantStatusPosition,
    stagePositions, handlePromote,
    handleGiveGrade, assessmentScore, setAssessmentScore,
    finalInterviewNotes, setFinalInterviewNotes, initQuestions,
    responses, handleQueue,
    showApplicationOnly = false
}: {
    applicant: any;
    onClose: () => void;
    modalTab: string;
    setModalTab: (tab: string) => void;
    getApplicantStatusPosition: (status: string) => number;
    stagePositions: Record<string, number>;
    handlePromote: (app: any, result?: 'pass' | 'fail') => void;
    handleGiveGrade?: (app: any, grade: string) => void;
    assessmentScore: string;
    setAssessmentScore: (score: string) => void;
    finalInterviewNotes: string;
    setFinalInterviewNotes: (notes: string) => void;
    initQuestions?: any[];
    responses?: Record<string, string>;
    handleQueue?: (app: any) => void;
    showApplicationOnly?: boolean;
}) {
    const [showPIS, setShowPIS] = useState(false);
    const [showEvaluationResults, setShowEvaluationResults] = useState(false);
    const [overallRating, setOverallRating] = useState(0);
    const [recommendation, setRecommendation] = useState('');
    const activeTab = showApplicationOnly ? 'application' : modalTab;

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-surface-950/20 backdrop-blur-sm"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: 10 }}
                className="relative w-full max-w-5xl bg-white shadow-[0_32px_128px_-16px_rgba(0,0,0,0.3)] overflow-hidden rounded-none flex flex-col max-h-[95vh] border border-surface-200 z-[110]"
            >
                {/* Header */}
                <div className="flex items-center justify-between px-10 py-10 border-b border-surface-100 bg-white">
                    <div className="flex items-center gap-6">
                        <div className="relative shrink-0">
                            <div className="w-16 h-16 rounded-2xl bg-surface-50 border border-surface-100 flex items-center justify-center text-[#005999] text-2xl font-semibold shadow-sm">
                                {applicant.applicant_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center shadow-sm">
                                <CheckCircle2 size={10} className="text-white" />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h2 className="text-2xl font-bold text-surface-900 tracking-tight">{applicant.applicant_name}</h2>
                                <span className={cn(
                                    "px-2.5 py-0.5 rounded-full text-[10px] font-semibold border",
                                    applicant.current_status === 'APPLIED' ? 'bg-blue-50 border-blue-100 text-[#0078d4]' :
                                        applicant.current_status === 'PASSED' || applicant.current_status === 'HIRED' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                                            applicant.current_status === 'REJECTED' || applicant.current_status === 'FAILED' ? 'bg-red-50 border-red-100 text-red-600' :
                                                'bg-amber-50 border-amber-100 text-amber-600'
                                )}>
                                    {applicant.current_status.replace(/_/g, ' ')}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-surface-500 font-medium">
                                <span>{applicant.position_title}</span>
                                <span className="w-1 h-1 rounded-full bg-surface-300" />
                                <span>{applicant.department}</span>
                                <span className="w-1 h-1 rounded-full bg-surface-300" />
                                <span className="text-xs text-surface-400">
                                    Applied {applicant.applied_at ? new Date(applicant.applied_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-2.5 text-surface-400 hover:text-surface-900 hover:bg-surface-50 transition-all rounded-xl border border-transparent hover:border-surface-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                {!showApplicationOnly && (
                    <div className="px-10 border-b border-surface-100 flex gap-0 relative z-[115]">
                        {[
                            { id: 'application', label: 'Application' },
                            { id: 'initial', label: 'Initial Interview' },
                            { id: 'assessment', label: 'Assessment' },
                            { id: 'final', label: 'Final Interview' },
                            { id: 'verdict', label: 'Verdict' }
                        ].map((step) => {
                            const isActive = activeTab === step.id;
                            const applicantPosition = typeof getApplicantStatusPosition === 'function' ? getApplicantStatusPosition(applicant.current_status) : 0;
                            const stepPosition = stagePositions ? stagePositions[step.id as keyof typeof stagePositions] : 0;
                            const isLocked = applicantPosition < stepPosition;
                            return (
                                <button
                                    key={step.id}
                                    disabled={isLocked}
                                    onClick={() => setModalTab(step.id as any)}
                                    className={cn(
                                        "relative px-6 py-4 text-xs font-semibold tracking-tight transition-all whitespace-nowrap border-b border-transparent -mb-px z-[120]",
                                        isActive ? "text-[#005999] border-[#005999]" :
                                            isLocked ? "text-surface-300 cursor-not-allowed" :
                                                "text-surface-500 hover:text-surface-900 hover:border-surface-200"
                                    )}
                                >
                                    <div className="flex items-center gap-2">
                                        {isLocked && <Shield size={10} className="opacity-40" />}
                                        {step.label}
                                    </div>
                                    {isActive && (
                                        <motion.div
                                            layoutId="activeTabIndicator"
                                            className="absolute bottom-[0px] left-0 right-0 h-[2px] bg-[#005999]"
                                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-12 bg-white custom-scrollbar relative">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="h-full relative z-[125]"
                        >
                            <>
                                {activeTab === 'application' && (
                                    <div className="space-y-5">
                                        {/* Section: Personal Details */}
                                        <div>
                                            <div className="flex items-center gap-2 mb-3">
                                                <User size={14} className="text-[#0078D4]" />
                                                <h4 className="text-xs font-semibold text-[#242424] tracking-wide">Personal Details</h4>
                                            </div>
                                            <div className="border border-[#E1E1E1] rounded-[4px] overflow-hidden bg-white">
                                                <div className="grid grid-cols-3 divide-x divide-[#E1E1E1]">
                                                    {[
                                                        { label: 'Civil Status', value: applicant.pis?.civil_status },
                                                        { label: 'Nationality', value: applicant.pis?.nationality },
                                                        { label: 'Phone Number', value: applicant.pis?.phone },
                                                    ].map((f, i) => (
                                                        <div key={i} className="px-5 py-3.5">
                                                            <p className="text-[11px] text-[#616161] mb-0.5">{f.label}</p>
                                                            <p className="text-[13px] font-semibold text-[#242424]">
                                                                {f.value || <span className="text-[#A0A0A0] font-normal">—</span>}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="border-t border-[#E1E1E1] grid grid-cols-3 divide-x divide-[#E1E1E1]">
                                                    {[
                                                        { label: 'Date of Birth', value: applicant.pis?.birth_date },
                                                        { label: 'Gender', value: applicant.pis?.gender },
                                                        { label: 'Email Address', value: applicant.pis?.email || applicant.applicant_email },
                                                    ].map((f, i) => (
                                                        <div key={i} className="px-5 py-3.5">
                                                            <p className="text-[11px] text-[#616161] mb-0.5">{f.label}</p>
                                                            <p className="text-[13px] font-semibold text-[#242424] truncate">
                                                                {f.value || <span className="text-[#A0A0A0] font-normal">—</span>}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* View Full PIS */}
                                        <button
                                            onClick={() => setShowPIS(!showPIS)}
                                            className="w-full flex items-center justify-between px-4 py-3 bg-[#F5F5F5] border border-[#E1E1E1] rounded-[4px] hover:bg-[#EBF3FC] hover:border-[#0078D4] transition-all group"
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <FileText size={16} className="text-[#0078D4]" />
                                                <div className="text-left">
                                                    <p className="text-[13px] font-semibold text-[#242424]">View Full PIS</p>
                                                    <p className="text-[11px] text-[#616161]">Personal Information Sheet — complete submitted data</p>
                                                </div>
                                            </div>
                                            <motion.div
                                                animate={{ rotate: showPIS ? 180 : 0 }}
                                                transition={{ duration: 0.15 }}
                                                className="text-[#616161] group-hover:text-[#0078D4]"
                                            >
                                                <ChevronDown size={16} />
                                            </motion.div>
                                        </button>

                                        {/* Full PIS Expandable Panel */}
                                        <AnimatePresence>
                                            {showPIS && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="space-y-4 border border-[#E1E1E1] rounded-[4px] p-5 bg-[#FAFAFA]">
                                                        {/* Addresses */}
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <MapPin size={13} className="text-[#0078D4]" />
                                                                <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">Addresses</p>
                                                            </div>
                                                            <div className="border border-[#E1E1E1] rounded-[4px] overflow-hidden bg-white grid grid-cols-2 divide-x divide-[#E1E1E1]">
                                                                <div className="px-4 py-3">
                                                                    <p className="text-[11px] text-[#616161] mb-0.5">Current Address</p>
                                                                    <p className="text-[13px] font-medium text-[#242424]">{applicant.pis?.current_address || <span className="text-[#A0A0A0]">—</span>}</p>
                                                                </div>
                                                                <div className="px-4 py-3">
                                                                    <p className="text-[11px] text-[#616161] mb-0.5">Permanent Address</p>
                                                                    <p className="text-[13px] font-medium text-[#242424]">{applicant.pis?.permanent_address || <span className="text-[#A0A0A0]">—</span>}</p>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Education */}
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <GraduationCap size={13} className="text-[#0078D4]" />
                                                                <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">Education</p>
                                                            </div>
                                                            <div className="border border-[#E1E1E1] rounded-[4px] overflow-hidden bg-white grid grid-cols-4 divide-x divide-[#E1E1E1]">
                                                                {[
                                                                    { label: 'Highest Education', value: applicant.pis?.highest_education },
                                                                    { label: 'School / University', value: applicant.pis?.school_name },
                                                                    { label: 'Degree / Course', value: applicant.pis?.degree },
                                                                    { label: 'Graduation Year', value: applicant.pis?.graduation_year },
                                                                ].map((f, i) => (
                                                                    <div key={i} className="px-4 py-3">
                                                                        <p className="text-[11px] text-[#616161] mb-0.5">{f.label}</p>
                                                                        <p className="text-[13px] font-medium text-[#242424] truncate">{f.value || <span className="text-[#A0A0A0]">—</span>}</p>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        {/* Work Experience */}
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <Briefcase size={13} className="text-[#0078D4]" />
                                                                <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">Work Experience</p>
                                                            </div>
                                                            {applicant.pis?.work_experience && applicant.pis.work_experience.length > 0 ? (
                                                                <div className="space-y-1.5">
                                                                    {applicant.pis.work_experience.map((exp: any, i: number) => (
                                                                        <div key={i} className="bg-white border border-[#E1E1E1] rounded-[4px] px-4 py-3">
                                                                            <div className="flex items-start justify-between">
                                                                                <div>
                                                                                    <p className="text-[13px] font-semibold text-[#242424]">{exp.position || 'Untitled Role'}</p>
                                                                                    <p className="text-[11px] text-[#616161]">{exp.company}</p>
                                                                                </div>
                                                                                <span className="text-[11px] text-[#A0A0A0] whitespace-nowrap ml-4">
                                                                                    {exp.duration_from || '—'} → {exp.duration_to || 'Present'}
                                                                                </span>
                                                                            </div>
                                                                            {exp.description && <p className="text-[11px] text-[#616161] mt-1.5 leading-relaxed">{exp.description}</p>}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                <div className="bg-white border border-[#E1E1E1] rounded-[4px] px-4 py-3">
                                                                    <span className="text-[#A0A0A0] text-[13px]">No work experience listed</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Skills */}
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <Award size={13} className="text-[#0078D4]" />
                                                                <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">Skills & Competencies</p>
                                                            </div>
                                                            <div className="bg-white border border-[#E1E1E1] rounded-[4px] px-4 py-3 flex flex-wrap gap-1.5">
                                                                {applicant.pis?.skills && applicant.pis.skills.length > 0 ? (
                                                                    applicant.pis.skills.map((s: string, i: number) => (
                                                                        <span key={i} className="px-2 py-0.5 bg-[#EBF3FC] text-[#0078D4] rounded-[2px] text-[11px] font-medium">{s}</span>
                                                                    ))
                                                                ) : (
                                                                    <span className="text-[#A0A0A0] text-[13px]">No skills listed</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Languages */}
                                                        {applicant.pis?.languages && applicant.pis.languages.length > 0 && (
                                                            <div>
                                                                <div className="flex items-center gap-2 mb-2">
                                                                    <Globe size={13} className="text-[#0078D4]" />
                                                                    <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">Languages</p>
                                                                </div>
                                                                <div className="bg-white border border-[#E1E1E1] rounded-[4px] px-4 py-3 flex flex-wrap gap-2">
                                                                    {applicant.pis.languages.map((l: any, i: number) => (
                                                                        <span key={i} className="px-2.5 py-1 bg-[#F5F5F5] border border-[#E1E1E1] rounded-[2px] text-[11px] text-[#242424] font-medium">
                                                                            {l.language}{l.proficiency && <span className="text-[#A0A0A0] ml-1">· {l.proficiency}</span>}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Certifications */}
                                                        {applicant.pis?.certifications && applicant.pis.certifications.length > 0 && (
                                                            <div>
                                                                <div className="flex items-center gap-2 mb-2">
                                                                    <Shield size={13} className="text-[#0078D4]" />
                                                                    <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">Certifications</p>
                                                                </div>
                                                                <div className="space-y-1.5">
                                                                    {applicant.pis.certifications.map((c: any, i: number) => (
                                                                        <div key={i} className="bg-white border border-[#E1E1E1] rounded-[4px] px-4 py-2.5 flex items-center justify-between">
                                                                            <div>
                                                                                <p className="text-[13px] font-semibold text-[#242424]">{c.name}</p>
                                                                                <p className="text-[11px] text-[#616161]">{c.issuer}</p>
                                                                            </div>
                                                                            {c.date && <span className="text-[11px] text-[#A0A0A0]">{c.date}</span>}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Emergency Contact */}
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <Phone size={13} className="text-[#0078D4]" />
                                                                <p className="text-[11px] font-semibold text-[#616161] uppercase tracking-wider">Emergency Contact</p>
                                                            </div>
                                                            <div className="border border-[#E1E1E1] rounded-[4px] overflow-hidden bg-white grid grid-cols-3 divide-x divide-[#E1E1E1]">
                                                                {[
                                                                    { label: 'Contact Name', value: applicant.pis?.emergency_contact_name },
                                                                    { label: 'Relationship', value: applicant.pis?.emergency_contact_relationship },
                                                                    { label: 'Phone Number', value: applicant.pis?.emergency_contact_phone },
                                                                ].map((f, i) => (
                                                                    <div key={i} className="px-4 py-3">
                                                                        <p className="text-[11px] text-[#616161] mb-0.5">{f.label}</p>
                                                                        <p className="text-[13px] font-medium text-[#242424]">{f.value || <span className="text-[#A0A0A0]">—</span>}</p>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {/* Two-column layout: Qualifications + Protocol Gate */}
                                        <div className={cn("grid gap-4", showApplicationOnly ? "grid-cols-1" : "grid-cols-12") }>
                                            <div className={cn("space-y-4", showApplicationOnly ? "col-span-1" : "col-span-8") }>
                                                {/* Education & Experience */}
                                                <div className="border border-[#E1E1E1] rounded-[4px] overflow-hidden bg-white">
                                                    <div className="grid grid-cols-2 divide-x divide-[#E1E1E1]">
                                                        <div className="px-5 py-4">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <GraduationCap size={14} className="text-[#0078D4]" />
                                                                <p className="text-[11px] font-semibold text-[#616161]">Education</p>
                                                            </div>
                                                            <div className="text-[13px] font-semibold text-[#242424] leading-snug">
                                                                {applicant.pis?.degree
                                                                    ? <div>
                                                                        <div className="truncate">{applicant.pis.degree}</div>
                                                                        <div className="text-[11px] text-[#616161] font-normal truncate mt-0.5">{applicant.pis.school_name}</div>
                                                                    </div>
                                                                    : <span className="text-[#A0A0A0] font-normal">Not provided</span>}
                                                            </div>
                                                        </div>
                                                        <div className="px-5 py-4">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <Briefcase size={14} className="text-[#0078D4]" />
                                                                <p className="text-[11px] font-semibold text-[#616161]">Most Recent Experience</p>
                                                            </div>
                                                            <div className="text-[13px] font-semibold text-[#242424] leading-snug">
                                                                {applicant.pis?.work_experience?.[0]
                                                                    ? <div>
                                                                        <div className="truncate">{applicant.pis.work_experience[0].position}</div>
                                                                        <div className="text-[11px] text-[#616161] font-normal truncate mt-0.5">{applicant.pis.work_experience[0].company}</div>
                                                                    </div>
                                                                    : <span className="text-[#A0A0A0] font-normal">Not provided</span>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Key Competencies */}
                                                <div className="border border-[#E1E1E1] rounded-[4px] bg-white px-5 py-4">
                                                    <div className="flex items-center gap-2 mb-2.5">
                                                        <Award size={14} className="text-[#0078D4]" />
                                                        <p className="text-[11px] font-semibold text-[#616161]">Key Competencies</p>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {applicant.pis?.skills && applicant.pis.skills.length > 0 ? (
                                                            applicant.pis.skills.map((s: string, i: number) => (
                                                                <span key={i} className="px-2 py-0.5 bg-[#F5F5F5] border border-[#E1E1E1] text-[#424242] rounded-[2px] text-[11px] font-medium">
                                                                    {s}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-[#A0A0A0] text-[13px]">No competencies listed</span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Submitted Resume */}
                                                <div className="border border-[#E1E1E1] rounded-[4px] bg-white px-5 py-4">
                                                    <div className="flex items-center gap-2 mb-2.5">
                                                        <FileText size={14} className="text-[#0078D4]" />
                                                        <p className="text-[11px] font-semibold text-[#616161]">Submitted Resume</p>
                                                    </div>
                                                    {applicant.resume_url ? (
                                                        <div className="flex items-center justify-between p-3 bg-[#FAFAFA] border border-[#E1E1E1] rounded-[4px]">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-9 h-9 bg-[#FFF4F4] rounded-[4px] flex items-center justify-center border border-[#FECACA]">
                                                                    <FileText size={16} className="text-[#DC2626]" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-[13px] font-semibold text-[#242424] truncate max-w-[240px]">
                                                                        {applicant.resume_name || 'Resume Document'}
                                                                    </p>
                                                                    <p className="text-[10px] text-[#A0A0A0]">PDF / DOCX</p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => window.open(applicant.resume_url, '_blank')}
                                                                    className="px-3 py-1.5 bg-white border border-[#D1D1D1] text-[#424242] hover:border-[#0078D4] hover:text-[#0078D4] hover:bg-[#EBF3FC] text-[11px] font-semibold rounded-[4px] transition-all flex items-center gap-1.5"
                                                                >
                                                                    <ExternalLink size={12} /> View
                                                                </button>
                                                                <a
                                                                    href={applicant.resume_url}
                                                                    download={applicant.resume_name || 'resume'}
                                                                    className="px-3 py-1.5 bg-[#0078D4] text-white hover:bg-[#106EBE] text-[11px] font-semibold rounded-[4px] transition-all flex items-center gap-1.5"
                                                                >
                                                                    <Download size={12} /> Download
                                                                </a>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="p-4 bg-[#FAFAFA] border border-dashed border-[#D1D1D1] rounded-[4px] text-center">
                                                            <FileText size={20} className="mx-auto text-[#C4C4C4] mb-1.5" />
                                                            <p className="text-[13px] text-[#A0A0A0]">No resume submitted</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {!showApplicationOnly && (
                                                <div className="col-span-4">
                                                    <div className="border border-[#E1E1E1] rounded-[4px] bg-[#FAFAFA] px-5 py-5 text-center flex flex-col items-center justify-center h-full">
                                                        <div className="w-11 h-11 bg-white rounded-[4px] flex items-center justify-center border border-[#E1E1E1] mb-3 text-[#0078D4]">
                                                            <Target size={20} />
                                                        </div>
                                                        <p className="text-[10px] font-semibold text-[#A0A0A0] uppercase tracking-wider mb-1">Protocol Gate</p>
                                                        <h3 className="text-base font-bold text-[#242424] leading-tight mb-4">Initial Interview</h3>

                                                        {applicant.current_status === 'APPLIED' ? (
                                                            <button
                                                                className="w-full py-3 bg-[#0078D4] text-white rounded-[3px] text-[13px] font-semibold tracking-wide hover:bg-[#0064B1] transition-all"
                                                                onClick={() => handleQueue?.(applicant)}
                                                            >
                                                                Start Interview
                                                            </button>
                                                        ) : (
                                                            <div className="w-full py-3 border border-[#E1E1E1] rounded-[3px] text-[13px] font-semibold tracking-wide text-[#616161] bg-white">
                                                                {applicant.current_status.replace(/_/g, ' ')}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'initial' && (
                                    <div className="max-w-4xl mx-auto py-12 text-center">
                                        <div className="w-20 h-20 bg-primary-50 rounded-2xl border border-primary-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                            <Users size={32} className="text-primary-600" />
                                        </div>
                                        <div className="max-w-md mx-auto space-y-6">
                                            <h3 className="text-xl font-bold text-surface-900 tracking-tight">Initial Interview</h3>
                                            <p className="text-sm text-surface-500 font-medium leading-relaxed">
                                                Assess core competencies and cultural fit through the standard screening process.
                                            </p>

                                            {applicant.current_status === 'INITIAL_INTERVIEW' || applicant.current_status === 'QUEUE_ASSIGNED' || applicant.current_status === 'INTERVIEW_IN_PROGRESS' ? (
                                                <div className="flex flex-col gap-3">
                                                    {(applicant.current_status === 'QUEUE_ASSIGNED' && applicant.queue_type === 'INITIAL') || (applicant.current_status === 'INTERVIEW_IN_PROGRESS' && applicant.queue_type === 'INITIAL') ? (
                                                        <div className="p-6 bg-primary-50 border border-primary-200 rounded-sm space-y-4 shadow-sm">
                                                            <div className="flex items-center justify-between">
                                                                <div className="flex items-center gap-2 text-primary-700 font-black text-[10px] uppercase tracking-widest italic">
                                                                    <Clock3 size={12} /> Status: {applicant.current_status === 'INTERVIEW_IN_PROGRESS' ? 'In Progress' : 'Queued'}
                                                                </div>
                                                                {applicant.queue_number && (
                                                                    <div className="px-3 py-1 bg-[#0078d4] text-white text-[10px] font-bold uppercase tracking-wider rounded-sm">
                                                                        #{String(applicant.queue_number).padStart(3, '0')}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <p className="text-[11px] text-[#0078d4] font-bold leading-relaxed text-left">
                                                                {applicant.current_status === 'INTERVIEW_IN_PROGRESS'
                                                                    ? "Candidate is currently in the initial interview."
                                                                    : "Candidate is in the waiting list for their initial interview."}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <button onClick={() => handleQueue?.(applicant)} className="w-full py-4 bg-white border border-[#0078d4] text-[#0078d4] hover:bg-surface-50 font-bold text-[10px] uppercase tracking-wider rounded-md transition-all shadow-sm">
                                                            Queue for Interview
                                                        </button>
                                                    )}

                                                    {applicant.current_status === 'INITIAL_INTERVIEW' && (
                                                        <button
                                                            onClick={() => setShowEvaluationResults(true)}
                                                            className="w-full py-4 bg-white border border-surface-200 text-surface-600 hover:bg-surface-50 font-bold text-[10px] uppercase tracking-wider rounded-md transition-all shadow-sm"
                                                        >
                                                            View Evaluation
                                                        </button>
                                                    )}

                                                    <div className="grid grid-cols-2 gap-3 mt-4">
                                                        <button onClick={() => handlePromote(applicant, 'pass')} className="py-4 bg-emerald-600 text-white font-bold text-[10px] uppercase tracking-wider rounded-md hover:bg-emerald-700 transition-all shadow-sm">
                                                            Approve
                                                        </button>
                                                        <button onClick={() => handlePromote(applicant, 'fail')} className="py-4 bg-red-600 text-white font-bold text-[10px] uppercase tracking-wider rounded-md hover:bg-red-700 transition-all shadow-sm">
                                                            Reject
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-md text-sm font-medium">
                                                    Stage completed. Candidate has moved to assessment.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'assessment' && (
                                    <div className="max-w-4xl mx-auto py-12 text-center">
                                        <div className="w-20 h-20 bg-primary-50 rounded-2xl border border-primary-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                            <LayoutGrid size={32} className="text-primary-600" />
                                        </div>
                                        <div className="max-w-md mx-auto space-y-6">
                                            <h3 className="text-xl font-bold text-surface-900 tracking-tight">Assessment</h3>
                                            <p className="text-sm text-surface-500 font-medium leading-relaxed">
                                                Enter the technical assessment score to record the result.
                                            </p>

                                            {applicant.current_status === 'ASSESSMENT' ? (
                                                <div className="flex flex-col gap-6 max-w-sm mx-auto">
                                                    <div className="relative border border-surface-200 rounded-md overflow-hidden focus-within:border-[#0078d4] transition-colors shadow-sm bg-white">
                                                        <div className="absolute top-4 left-5 text-[10px] font-bold text-surface-400 uppercase tracking-wider">Assessment Score</div>
                                                        <input
                                                            type="number" min={0} max={100}
                                                            value={assessmentScore}
                                                            onChange={e => setAssessmentScore(e.target.value)}
                                                            className="w-full pt-10 pb-6 text-center text-4xl font-bold text-surface-900 border-none focus:ring-0"
                                                        />
                                                        <div className="absolute right-5 bottom-6 text-2xl font-black text-surface-200">%</div>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <button disabled={!assessmentScore} onClick={() => handleGiveGrade?.(applicant, assessmentScore)} className="py-3 bg-[#0078d4] text-white font-bold text-sm rounded-md hover:bg-[#005a9e] transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed">
                                                            Post Decision
                                                        </button>
                                                        <button onClick={() => handlePromote(applicant, 'fail')} className="py-3 bg-white border border-red-200 text-red-600 font-bold text-sm rounded-md hover:bg-red-50 transition-all shadow-sm">
                                                            Reject
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-md text-sm font-medium">
                                                    Assessment score recorded: {applicant.assessment_score}%
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'final' && (
                                    <div className="max-w-4xl mx-auto py-12 text-center">
                                        <div className="w-20 h-20 bg-primary-50 rounded-2xl border border-primary-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                            <Shield size={32} className="text-primary-600" />
                                        </div>
                                        <div className="max-w-md mx-auto space-y-6 flex flex-col relative z-[130]">
                                            <h3 className="text-xl font-bold text-surface-900 tracking-tight relative z-[135]">Final Interview</h3>
                                            <p className="text-sm text-surface-500 font-medium leading-relaxed relative z-[135]">
                                                Final evaluation and executive sign-off.
                                            </p>

                                            {applicant.current_status === 'FINAL_INTERVIEW' || (applicant.current_status === 'QUEUE_ASSIGNED' && applicant.queue_type === 'FINAL') ? (
                                                <div className="flex flex-col gap-4 relative z-[135]">
                                                    {applicant.current_status === 'QUEUE_ASSIGNED' && applicant.queue_type === 'FINAL' ? (
                                                        <div className="p-6 bg-primary-50 border border-primary-200 rounded-sm space-y-4 shadow-sm">
                                                            <div className="flex items-center justify-between">
                                                                <div className="flex items-center gap-2 text-primary-700 font-black text-[10px] uppercase tracking-widest italic">
                                                                    <Clock3 size={12} /> Status: Queued
                                                                </div>
                                                                {applicant.queue_number && (
                                                                    <div className="px-3 py-1 bg-[#0078d4] text-white text-[10px] font-bold uppercase tracking-wider rounded-sm shadow-sm">
                                                                        #{String(applicant.queue_number).padStart(3, '0')}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <p className="text-[11px] text-[#0078d4] font-bold leading-relaxed text-left">
                                                                Candidate is in the waiting list for their final interview.
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <textarea
                                                                value={finalInterviewNotes}
                                                                onChange={e => setFinalInterviewNotes(e.target.value)}
                                                                placeholder="Final interview notes & executive summary..."
                                                                className="w-full p-6 bg-white border border-surface-200 rounded-sm text-xs font-bold text-surface-900 placeholder:text-surface-300 resize-none h-40 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 shadow-sm transition-all italic"
                                                            />
                                                            <button onClick={() => handleQueue?.(applicant)} className="w-full py-4 bg-white border border-[#0078d4] text-[#0078d4] hover:bg-surface-50 font-bold text-[10px] uppercase tracking-wider rounded-md transition-all shadow-sm">
                                                                Queue for Final Interview
                                                            </button>
                                                        </>
                                                    )}
                                                    <button onClick={() => setModalTab('verdict')} className="w-full py-4 bg-[#0078d4] text-white font-bold text-[11px] uppercase tracking-wider rounded-md hover:bg-[#005a9e] transition-all shadow-md">
                                                        Finish Assessment
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-surface-100 text-surface-600 rounded-xl text-sm font-medium">
                                                    Status: {applicant.current_status.replace(/_/g, ' ')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'verdict' && (
                                    <div className="max-w-4xl mx-auto py-16 text-center">
                                        {applicant.current_status === 'PASSED' || applicant.current_status === 'HIRED' ? (
                                            <>
                                                <div className="w-24 h-24 bg-emerald-50 rounded-full border border-emerald-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                                    <CheckCircle2 size={48} className="text-emerald-500" />
                                                </div>
                                                <h3 className="text-2xl font-bold text-surface-900 tracking-tight mb-2">Requirement Met: Passed</h3>
                                                <p className="text-surface-400 font-medium">Candidate has successfully completed all stages.</p>
                                            </>
                                        ) : applicant.current_status === 'REJECTED' || applicant.current_status === 'FAILED' ? (
                                            <>
                                                <div className="w-24 h-24 bg-red-50 rounded-full border border-red-100 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                                    <X size={48} className="text-red-500" />
                                                </div>
                                                <h3 className="text-2xl font-bold text-surface-900 tracking-tight mb-2">Requirement Not Met: Rejected</h3>
                                                <p className="text-surface-400 font-medium">Candidate did not meet the requirements for this role.</p>
                                            </>
                                        ) : (
                                            <div className="flex flex-col items-center gap-6">
                                                <div className="w-20 h-20 bg-surface-50 rounded-2xl border border-surface-200 flex items-center justify-center shadow-sm">
                                                    <Shield size={32} className="text-surface-400" />
                                                </div>
                                                <div className="space-y-2">
                                                    <h3 className="text-xl font-bold text-surface-900 tracking-tight">Pending Overall Verdict</h3>
                                                    <p className="text-sm text-surface-500 font-medium">Final decision required to conclude the recruitment process.</p>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4 w-full max-w-sm mt-4">
                                                    <button onClick={() => handlePromote(applicant, 'pass')} className="py-4 bg-emerald-600 text-white font-bold text-[10px] uppercase tracking-wider rounded-md hover:bg-emerald-700 transition-all shadow-sm">
                                                        Post Hire
                                                    </button>
                                                    <button onClick={() => handlePromote(applicant, 'fail')} className="py-4 bg-red-600 text-white font-bold text-[10px] uppercase tracking-wider rounded-md hover:bg-red-700 transition-all shadow-sm">
                                                        Post Reject
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        </motion.div>
                    </AnimatePresence>
                </div>

                <div className="px-10 py-5 bg-surface-50 border-t border-surface-100 flex items-center justify-between">
                    <p className="text-[10px] font-bold text-surface-400 tracking-wider uppercase">RecruitMS v1.0</p>
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-white border border-surface-200 text-surface-900 text-[10px] font-bold uppercase tracking-wider shadow-sm hover:bg-surface-100 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </motion.div>
            {/* Direct Evaluation Popup */}
            <AnimatePresence>
                {showEvaluationResults && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] bg-surface-900/40 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-surface-200 rounded-sm"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between px-8 py-6 border-b border-surface-200 bg-surface-50">
                                <div>
                                    <h2 className="text-xl font-bold text-surface-900 uppercase tracking-tight leading-none">Evaluation Questions</h2>
                                    <p className="text-surface-500 text-[10px] font-bold uppercase tracking-wider mt-2 flex items-center gap-2">
                                        <LayoutGrid size={12} /> Stage: Initial Interview
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowEvaluationResults(false)}
                                    className="p-2 hover:bg-surface-200 rounded-sm text-surface-400 hover:text-surface-900 transition-all"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-10 space-y-12">
                                {/* Metadata Grid */}
                                <div className="grid grid-cols-4 border border-surface-300 rounded-sm overflow-hidden">
                                    <div className="p-4 bg-surface-50 border-r border-surface-300">
                                        <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest mb-1 italic">Interviewer</p>
                                        <p className="text-xs font-bold text-surface-900">{applicant.interviewer_name || 'Sarah Johnson'}</p>
                                    </div>
                                    <div className="p-4 bg-white border-r border-surface-300">
                                        <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest mb-1 italic">Session Facility</p>
                                        <p className="text-xs font-bold text-surface-900">{applicant.interview_room || 'Room Alpha'}</p>
                                    </div>
                                    <div className="p-4 bg-surface-50 border-r border-surface-300">
                                        <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest mb-1 italic">Commencement</p>
                                        <p className="text-xs font-bold text-surface-900">{applicant.interview_completed_at ? formatDate(applicant.interview_completed_at) : '—'}</p>
                                    </div>
                                    <div className="p-4 bg-white">
                                        <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest mb-1 italic">Protocol Status</p>
                                        <p className="text-xs font-bold text-vibrant-emerald">COMMIT_VERIFIED</p>
                                    </div>
                                </div>

                                {/* Questions & Responses */}
                                <div className="space-y-6">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-8 h-8 rounded-sm bg-primary-50 flex items-center justify-center border border-primary-100">
                                            <ClipboardCheck size={16} className="text-primary-600" />
                                        </div>
                                        <h3 className="text-sm font-black text-surface-900 uppercase tracking-[0.2em]">Questionnaire Responses</h3>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4">
                                        {(initQuestions || []).map((q: any, i: number) => (
                                            <div key={q.id} className="p-6 bg-surface-50 border border-surface-200 rounded-sm">
                                                <div className="flex justify-between items-start mb-4">
                                                    <h4 className="text-xs font-black text-surface-800 uppercase tracking-tight italic flex items-center gap-3">
                                                        <span className="w-5 h-5 bg-surface-200 flex items-center justify-center text-[10px] rounded-full">{i + 1}</span>
                                                        {q.question_text}
                                                    </h4>
                                                </div>
                                                <div className="bg-white p-4 border border-surface-200 rounded-sm min-h-[60px]">
                                                    {q.answer_type === 'rating' ? (
                                                        <div className="flex gap-2">
                                                            {[1, 2, 3, 4, 5].map(star => (
                                                                <Star
                                                                    key={star}
                                                                    size={18}
                                                                    fill={Number(responses && responses[q.id]) >= star ? "#0078D4" : "none"}
                                                                    className={Number(responses && responses[q.id]) >= star ? "text-primary-600" : "text-surface-300"}
                                                                />
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-sm text-surface-600 leading-relaxed">
                                                            {responses && responses[q.id] ? String(responses[q.id]) : 'No observations logged for this metric.'}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Final Summary */}
                                <div className="pt-10 border-t border-surface-200 grid md:grid-cols-2 gap-8">
                                    <div className="p-6 bg-white border border-surface-200 rounded-sm">
                                        <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-4 italic">Overall Rating & Fit</p>
                                        <div className="flex items-center gap-4">
                                            <div className="flex gap-1">
                                                {[1, 2, 3, 4, 5].map(n => (
                                                    <Star key={n} size={28} fill={overallRating >= n ? "#EAB308" : "none"} className={overallRating >= n ? "text-yellow-500" : "text-surface-200"} />
                                                ))}
                                            </div>
                                            <span className="text-2xl font-black text-surface-900 italic">{overallRating}/5</span>
                                        </div>
                                    </div>
                                    <div className="p-6 bg-white border border-surface-200 rounded-sm">
                                        <p className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-4 italic">Strategic Recommendation</p>
                                        <div className="flex items-center gap-3">
                                            <div className={cn(
                                                "px-6 py-3 rounded-sm text-xs font-black uppercase tracking-[0.2em] italic border",
                                                recommendation === 'PASSED' ? "bg-emerald-50 border-emerald-200 text-emerald-600" :
                                                    recommendation === 'FAILED' ? "bg-red-50 border-red-200 text-red-600" :
                                                        "bg-primary-50 border-primary-200 text-primary-600"
                                            )}>
                                                {recommendation || 'PENDING_DECISION'}
                                            </div>
                                            <Shield size={24} className={recommendation === 'PASSED' ? "text-emerald-600" : "text-surface-300"} />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="px-8 py-6 bg-surface-50 border-t border-surface-200 flex justify-between items-center">
                                <p className="text-[10px] text-surface-400 font-bold uppercase tracking-widest flex items-center gap-2">
                                    <Shield size={12} /> Confidential - Internal Use Only
                                </p>
                                <button
                                    onClick={() => setShowEvaluationResults(false)}
                                    className="px-8 py-3 bg-surface-900 text-white rounded-sm text-[10px] font-black uppercase tracking-[0.2em] hover:bg-surface-800 transition-all shadow-lg"
                                >
                                    Close Details
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>,
        document.body
    );
}
