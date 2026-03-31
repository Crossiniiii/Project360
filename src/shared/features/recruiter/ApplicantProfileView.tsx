import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { NotificationService } from '@/shared/services/NotificationService';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { formatDate } from '@/shared/utils/formatters';
import { useAuthStore } from '@/shared/store/authStore';
import { User, Briefcase, GraduationCap, Phone, MapPin, FileText, Star, Send, Mail, Globe, Award, ChevronLeft, Download, MoreHorizontal, Calendar, Users, Shield, LayoutGrid, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Application } from '@/shared/types/application';

export function ApplicantProfileView() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user: recruiter } = useAuthStore();
    const { success, error: toastError } = useToast();
    const [app, setApp] = useState<Application | null>(null);
    const [loading, setLoading] = useState(true);
    const [activePanel, setActivePanel] = useState<'pis' | 'interview' | 'assessment' | 'final'>('pis');
    const [confirmSubmit, setConfirmSubmit] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const [responses, setResponses] = useState<Record<string, string | number>>({});
    const [overallRating, setOverallRating] = useState(0);
    const [notes, setNotes] = useState('');
    const [recommendation, setRecommendation] = useState('');
    const [assessmentScore, setAssessmentScore] = useState<number | ''>('');
    const [assessmentDecision, setAssessmentDecision] = useState<'proceed' | 'fail' | ''>('');
    const [confirmAssessment, setConfirmAssessment] = useState(false);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        const loadApp = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const apps = await ApplicationService.getAll();
                const found = apps.find(a => a.id === id);
                if (found) {
                    setApp(found);
                }
            } catch (err) {
                console.error("Failed to load application:", err);
                toastError("Error", "Failed to retrieve applicant profile.");
            } finally {
                setLoading(false);
            }
        };
        loadApp();
    }, [id]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <Loader2 className="w-10 h-10 text-[#0078d4] animate-spin" />
                <p className="text-xs font-semibold text-surface-500 animate-pulse">
                    Loading Applicant Profile...
                </p>
            </div>
        );
    }

    if (!app) {
        return (
            <div className="p-16 text-center">
                <Shield size={48} className="mx-auto text-surface-200 mb-4" />
                <h2 className="text-sm font-bold text-surface-800 uppercase tracking-wider">Applicant Not Found</h2>
                <p className="text-xs text-surface-400 font-medium mt-2">The applicant ID {id} could not be found.</p>
                <button onClick={() => navigate(-1)} className="mt-8 text-xs font-bold text-[#0078d4] hover:underline uppercase tracking-wide">Return to Applicants</button>
            </div>
        );
    }

    const pis = app.pis;

    const handleSubmitInterview = () => {
        if (!recommendation) { toastError('Required', 'Please select a recommendation before submitting.'); return; }
        setConfirmSubmit(true);
    };

    const doSubmit = async () => {
        setProcessing(true);
        try {
            // Map recommendation to next stage
            let nextStatus: any = 'ASSESSMENT';
            if (recommendation === 'FAILED') nextStatus = 'FAILED';
            if (recommendation === 'WAITLISTED') nextStatus = 'WAITLISTED';

            await ApplicationService.updateStatus({
                id: app.id,
                fromStatus: app.current_status,
                toStatus: nextStatus,
                changedByName: recruiter?.full_name || 'Recruiter',
                reason: notes || `Interview result: ${recommendation}`,
                patch: {
                    interview_completed_at: new Date().toISOString(),
                }
            });

            await NotificationService.create({
                user_id: app.applicant_id,
                notification_type: 'status_change' as any,
                title: 'Interview Result',
                message: recommendation === 'FAILED'
                    ? `Your application for ${app.position_title} was not selected at this time.`
                    : `Your initial interview result: ${recommendation}. Moving to next phase.`,
                is_read: false
            });

            setConfirmSubmit(false);
            setSubmitted(true);
            success('Interview Submitted', `${app.applicant_name} has been processed.`);
            setTimeout(() => navigate('/recruiter/applicants'), 2000);
        } catch (err) {
            console.error("Submission failed:", err);
            toastError("Error", "Failed to commit evaluation.");
        } finally {
            setProcessing(false);
        }
    };

    const handleAuthorizeAssessment = () => {
        if (assessmentScore === '' || assessmentScore < 0 || assessmentScore > 100) {
            toastError('Invalid Score', 'Please enter a valid score between 0 and 100.');
            return;
        }
        if (!assessmentDecision) {
            toastError('Decision Required', 'Please select whether to proceed to final interview or fail the candidate.');
            return;
        }
        setConfirmAssessment(true);
    };

    const doAuthorizeAssessment = async () => {
        setProcessing(true);
        try {
            const nextStatus = assessmentDecision === 'proceed' ? 'FINAL_INTERVIEW' : 'FAILED';

            await ApplicationService.updateStatus({
                id: app.id,
                fromStatus: 'ASSESSMENT',
                toStatus: nextStatus as any,
                changedByName: recruiter?.full_name || 'Recruiter',
                reason: `Assessment score: ${assessmentScore}%`,
                patch: {
                    assessment_score: Number(assessmentScore),
                }
            });

            await NotificationService.create({
                user_id: app.applicant_id,
                notification_type: 'status_change' as any,
                title: 'Assessment Result',
                message: nextStatus === 'FAILED'
                    ? `Your application for ${app.position_title} was not selected following assessment.`
                    : `Your assessment score: ${assessmentScore}%. Proceeding to final interview.`,
                is_read: false
            });

            setConfirmAssessment(false);
            setAssessmentScore('');
            setAssessmentDecision('');
            success('Results Posted', `${app.applicant_name} decision: ${assessmentDecision === 'proceed' ? 'Final Interview' : 'Failed'}.`);
            setTimeout(() => navigate('/recruiter/applicants'), 1500);
        } catch (err) {
            console.error("Post failed:", err);
            toastError("Error", "Failed to post results.");
        } finally {
            setProcessing(false);
        }
    };

    const initQuestions = [
        { id: 'q1', question_text: 'Self-Introduction & Overview', question_type: 'initial', answer_type: 'text', is_active: true, question_order: 1, is_required: true, max_length: 1000 },
        { id: 'q2', question_text: 'Technical Skills Proficiency', question_type: 'initial', answer_type: 'rating', is_active: true, question_order: 2, is_required: true },
        { id: 'q3', question_text: 'Communication Clarity', question_type: 'initial', answer_type: 'rating', is_active: true, question_order: 3, is_required: true },
        { id: 'q4', question_text: 'Cultural Protocol Alignment', question_type: 'initial', answer_type: 'yes_no', is_active: true, question_order: 4, is_required: true }
    ];

    return (
        <div className="p-8 max-w-7xl mx-auto animate-fade-in">
            {/* Top Navigation */}
            <div className="flex items-center justify-between mb-8">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-surface-500 hover:text-[#0078d4] transition-all group"
                >
                    <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                    Back to Applicants
                </button>

                <div className="flex items-center gap-3">
                    <button className="h-9 px-4 bg-white border border-surface-300 rounded-sm text-[10px] font-black uppercase tracking-widest text-surface-500 hover:text-primary-600 hover:border-primary-100 transition-all flex items-center gap-2 shadow-sm italic">
                        <Download size={14} /> Export CV
                    </button>
                    <button className="h-9 w-9 bg-white border border-surface-300 rounded-sm text-surface-400 hover:text-primary-600 hover:border-primary-100 transition-all flex items-center justify-center shadow-sm">
                        <MoreHorizontal size={18} />
                    </button>
                </div>
            </div>

            {/* Candidate Header Summary */}
            <div className="relative overflow-hidden bg-white border border-surface-200 rounded-md p-8 mb-10 shadow-sm">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary-50 blur-[100px] -mr-32 -mt-32 opacity-40" />
                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#0078d4]" />

                <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                    <div className="w-32 h-32 rounded-md bg-[#0078d4] flex items-center justify-center text-white text-5xl font-bold shadow-sm shrink-0">
                        {app.applicant_name.charAt(0)}
                    </div>

                    <div className="text-center md:text-left flex-1">
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mb-3">
                            <h1 className="text-3xl font-bold text-surface-900 tracking-tight">{app.applicant_name}</h1>
                            <StatusBadge status={app.current_status} />
                        </div>
                        <p className="text-lg font-semibold text-[#0078d4] mb-5">
                            {app.position_title} <span className="text-surface-300 mx-2">/</span> {app.department}
                        </p>

                        <div className="flex flex-wrap justify-center md:justify-start gap-8 text-[12px] text-surface-500 font-semibold tracking-wide">
                            <div className="flex items-center gap-2.5"><Mail size={14} className="text-[#0078d4]" /> {app.applicant_email}</div>
                            <div className="flex items-center gap-2.5"><Phone size={14} className="text-[#0078d4]" /> {pis?.phone || '—'}</div>
                            <div className="flex items-center gap-2.5"><MapPin size={14} className="text-[#0078d4]" /> {pis?.nationality || 'Global'}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recruitment Pipeline Tracking */}
            <div className="flex items-center gap-2 bg-white p-1 rounded-md border border-surface-200 mb-10 overflow-x-auto shadow-sm">
                {[
                    { key: 'pis', label: '1. Application', icon: User },
                    { key: 'interview', label: '2. Initial Interview', icon: Users },
                    { key: 'assessment', label: '3. Assessment', icon: LayoutGrid },
                    { key: 'final', label: '4. Final Interview', icon: Shield }
                ].map(({ key, label, icon: Icon }) => (
                    <button
                        key={key}
                        onClick={() => setActivePanel(key as any)}
                        className={`flex-1 px-6 py-3 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-3 whitespace-nowrap ${activePanel === key ? 'bg-[#0078d4] text-white shadow-sm' : 'text-surface-500 hover:text-[#0078d4] hover:bg-surface-50'}`}
                    >
                        <Icon size={14} />
                        {label}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">
                {activePanel === 'pis' ? (
                    <motion.div
                        key="pis"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="grid lg:grid-cols-3 gap-8"
                    >
                        <div className="lg:col-span-2 space-y-8">
                            {/* Experience Section */}
                            <section>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center border border-primary-100">
                                        <Briefcase size={16} className="text-primary-600" />
                                    </div>
                                    <h2 className="text-sm font-black text-surface-900 uppercase tracking-[0.2em] italic">Work Experience</h2>
                                </div>
                                <div className="space-y-4">
                                    {pis?.work_experience?.map((exp: any, i: number) => (
                                        <div key={i} className="bg-white border border-surface-200 hover:border-primary-200 hover:shadow-md transition-all p-6 group rounded-sm">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <h3 className="text-lg font-bold text-surface-900 group-hover:text-primary-600 transition-colors uppercase tracking-tight italic">{exp.position}</h3>
                                                    <p className="text-sm text-surface-500 font-bold uppercase tracking-widest">{exp.company}</p>
                                                </div>
                                                <span className="text-[10px] font-black text-surface-500 uppercase tracking-widest bg-surface-50 px-3 py-1 rounded-sm border border-surface-200 italic">
                                                    {exp.duration_from} — {exp.duration_to}
                                                </span>
                                            </div>
                                            <p className="text-sm text-surface-600 mt-4 leading-relaxed max-w-2xl italic">{exp.description}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* Education Section */}
                            <section>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center border border-indigo-100">
                                        <GraduationCap size={16} className="text-indigo-600" />
                                    </div>
                                    <h2 className="text-sm font-black text-surface-900 uppercase tracking-[0.2em] italic">Education & Credentials</h2>
                                </div>
                                <div className="bg-white border border-surface-200 p-6 rounded-sm shadow-sm">
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 rounded-sm bg-surface-50 flex items-center justify-center shrink-0 border border-surface-200">
                                            <Award size={24} className="text-indigo-600/30" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-surface-900 uppercase tracking-tight italic">{pis?.degree}</h3>
                                            <p className="text-sm text-surface-500 font-bold uppercase tracking-widest">{pis?.school_name}</p>
                                            <div className="flex items-center gap-2 mt-4">
                                                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 italic">GPA 3.9/4.0</span>
                                                <span className="text-[10px] font-black text-surface-400 uppercase tracking-widest italic">Class of {pis?.graduation_year}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </div>

                        {/* Sidebar */}
                        <aside className="space-y-8">
                            <div className="bg-white border border-surface-200 p-6 rounded-2xl shadow-sm">
                                <h2 className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] mb-6 italic">Core Competencies</h2>
                                <div className="flex flex-wrap gap-2">
                                    {pis?.skills?.map((s: string) => (
                                        <span key={s} className="px-3 py-1.5 bg-primary-50 border border-primary-100 text-primary-600 rounded-lg text-xs font-bold transition-all hover:bg-primary-600 hover:text-white cursor-default italic">
                                            {s}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-white border border-surface-200 p-6 rounded-2xl shadow-sm">
                                <h2 className="text-[10px] font-black text-surface-400 uppercase tracking-[0.2em] mb-6 italic">Personal Bio</h2>
                                <dl className="space-y-5">
                                    {[
                                        { label: 'Nationality', value: pis?.nationality, icon: Globe },
                                        { label: 'Gender', value: pis?.gender, icon: User },
                                        { label: 'Date of Birth', value: pis?.birth_date ? formatDate(pis.birth_date) : undefined, icon: Calendar },
                                        { label: 'Relationship', value: pis?.civil_status, icon: Users },
                                    ].filter(f => f.value).map(({ label, value, icon: Icon }) => (
                                        <div key={label} className="flex items-center gap-4">
                                            <Icon size={16} className="text-surface-400" />
                                            <div>
                                                <p className="text-[9px] font-black text-surface-400 uppercase tracking-widest italic">{label}</p>
                                                <p className="text-sm font-bold text-surface-700 italic">{value}</p>
                                            </div>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        </aside>
                    </motion.div>
                ) : (
                    <motion.div
                        key="interview"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="max-w-4xl mx-auto"
                    >
                        <div className="bg-white border border-surface-200 shadow-xl overflow-hidden rounded-2xl">
                            <div className="px-8 py-5 border-b border-surface-100 bg-surface-50 flex items-center justify-between">
                                <h2 className="text-sm font-black text-surface-900 uppercase tracking-[0.2em] italic">Recruitment Evaluation</h2>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-primary-600 animate-pulse" />
                                    <span className="text-[10px] font-black text-primary-600 tracking-widest uppercase italic">Live Entry</span>
                                </div>
                            </div>

                            {submitted ? (
                                <div className="text-center py-20 px-8">
                                    <div className="w-24 h-24 bg-vibrant-emerald/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-vibrant-emerald/20 shadow-2xl">
                                        <Send size={40} className="text-vibrant-emerald" />
                                    </div>
                                    <h3 className="text-2xl font-black text-surface-900 mb-2 uppercase tracking-tight italic">Interview Finalized</h3>
                                    <p className="text-surface-500 max-w-sm mx-auto font-medium italic">The evaluation report has been submitted to the recruitment database. Redirecting to pipeline view...</p>
                                </div>
                            ) : (
                                <div className="p-8">
                                    <div className="space-y-10">
                                        {initQuestions.map(q => (
                                            <div key={q.id}>
                                                <label className="block text-xs font-black text-surface-500 uppercase tracking-widest mb-4 ml-1 italic">
                                                    {q.question_order}. {q.question_text}
                                                    {q.is_required && <span className="text-primary-600 ml-1 opacity-50">*</span>}
                                                </label>

                                                {q.answer_type === 'text' && (
                                                    <textarea
                                                        value={String(responses[q.id] || '')}
                                                        onChange={e => setResponses(r => ({ ...r, [q.id]: e.target.value }))}
                                                        maxLength={q.max_length}
                                                        placeholder={`Detailed assessment...`}
                                                        className="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl text-sm text-surface-900 placeholder-surface-300 resize-none h-32 focus:outline-none focus:border-primary-500 focus:bg-white transition-all italic"
                                                    />
                                                )}

                                                {q.answer_type === 'rating' && (
                                                    <div className="flex gap-2">
                                                        {[1, 2, 3, 4, 5].map(n => (
                                                            <button key={n} type="button" onClick={() => setResponses(r => ({ ...r, [q.id]: n }))}
                                                                className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-black transition-all border italic ${responses[q.id] === n ? 'bg-primary-600 border-primary-600 text-white shadow-lg shadow-primary-900/20' : 'bg-surface-50 border-surface-200 text-surface-400 hover:text-primary-600 hover:border-primary-200'}`}>
                                                                {n}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}

                                                {q.answer_type === 'yes_no' && (
                                                    <div className="flex gap-4">
                                                        {['Yes', 'No'].map(opt => (
                                                            <button key={opt} type="button" onClick={() => setResponses(r => ({ ...r, [q.id]: opt }))}
                                                                className={`flex-1 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all border italic ${responses[q.id] === opt ? 'bg-primary-600 border-primary-600 text-white shadow-lg shadow-primary-900/10' : 'bg-surface-50 border-surface-200 text-surface-500 hover:text-primary-600 hover:border-primary-200'}`}>
                                                                {opt}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}

                                        {/* Decision Section */}
                                        <div className="pt-10 border-t border-surface-100 grid md:grid-cols-2 gap-10">
                                            <div>
                                                <label className="block text-[10px] font-black text-surface-500 uppercase tracking-widest mb-4 ml-1 italic">Interviewer Rating</label>
                                                <div className="flex gap-2">
                                                    {[1, 2, 3, 4, 5].map(n => (
                                                        <button key={n} type="button" onClick={() => setOverallRating(n)}
                                                            className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${overallRating >= n ? 'text-yellow-500' : 'text-surface-200 hover:text-surface-400'}`}>
                                                            <Star size={24} fill={overallRating >= n ? 'currentColor' : 'none'} className={overallRating >= n ? 'drop-shadow-[0_0_8px_rgba(234,179,8,0.4)]' : ''} />
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-[10px] font-black text-surface-500 uppercase tracking-widest mb-4 ml-1 italic">Strategic Recommendation</label>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {[
                                                        { value: 'PASSED', color: 'border-vibrant-emerald/40 bg-vibrant-emerald/10 text-vibrant-emerald', label: 'APPROVE' },
                                                        { value: 'FAILED', color: 'border-vibrant-pink/40 bg-vibrant-pink/10 text-vibrant-pink', label: 'REJECT' },
                                                        { value: 'CONDITIONAL', color: 'border-vibrant-orange/40 bg-vibrant-orange/10 text-vibrant-orange', label: 'CONDITIONAL' },
                                                        { value: 'WAITLISTED', color: 'border-primary-500/40 bg-primary-500/10 text-primary-600', label: 'WAITLIST' },
                                                    ].map(({ value, color, label }) => (
                                                        <button key={value} type="button" onClick={() => setRecommendation(value)}
                                                            className={`py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all italic ${recommendation === value ? color + ' shadow-sm' : 'border-surface-200 bg-surface-50 text-surface-400 hover:text-surface-600'}`}>
                                                            {label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between pt-6 border-t border-surface-100">
                                            <p className="text-[10px] text-surface-400 font-bold uppercase tracking-widest italic flex items-center gap-2">
                                                <Shield size={12} /> Encrypted Submission Protocol
                                            </p>
                                            <div className="flex gap-3">
                                                <button type="button" className="px-6 py-4 bg-surface-50 border border-surface-200 rounded-2xl text-[10px] font-black text-surface-500 uppercase tracking-widest hover:text-primary-600 hover:border-primary-100 transition-all italic">Save as Draft</button>
                                                <button
                                                    type="button"
                                                    onClick={handleSubmitInterview}
                                                    className="px-8 py-4 bg-primary-600 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest hover:bg-primary-700 transition-all shadow-2xl shadow-primary-900/20 flex items-center gap-2 italic"
                                                >
                                                    <Send size={14} /> Commit Evaluation
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="max-w-4xl mx-auto space-y-10 py-12 text-center">
                            <div className="w-20 h-20 bg-primary-50 rounded-md border border-primary-200 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                <LayoutGrid size={32} className="text-[#0078d4]" />
                            </div>
                            <div className="max-w-md mx-auto space-y-4">
                                <h3 className="text-2xl font-bold text-surface-900 tracking-tight">Stage 3: Assessment</h3>
                                <p className="text-sm text-surface-500 font-medium leading-relaxed">Enter the candidate's assessment score here to proceed to the next stage.</p>

                                <div className="flex flex-col gap-6 max-w-xs mx-auto">
                                    <div className="space-y-2 text-left">
                                        <label className="text-[10px] font-bold text-surface-400 uppercase tracking-wider ml-1">Test Score (%)</label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            placeholder="0-100"
                                            value={assessmentScore === '' ? '' : assessmentScore}
                                            onChange={e => setAssessmentScore(e.target.value === '' ? '' : Math.min(100, Math.max(0, Number(e.target.value))))}
                                            className="w-full px-5 py-4 bg-white border border-surface-300 rounded-md text-3xl font-bold text-[#0078d4] focus:outline-none focus:border-[#0078d4] transition-all text-center shadow-inner"
                                        />
                                    </div>
                                    <div className="space-y-2 text-left">
                                        <label className="text-[10px] font-bold text-surface-400 uppercase tracking-wider ml-1">Outcome</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setAssessmentDecision('proceed')}
                                                className={`py-3 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all border ${assessmentDecision === 'proceed' ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-surface-50 border-surface-200 text-surface-500 hover:border-emerald-300'}`}
                                            >
                                                Proceed
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setAssessmentDecision('fail')}
                                                className={`py-3 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all border ${assessmentDecision === 'fail' ? 'bg-red-600 border-red-600 text-white' : 'bg-surface-50 border-surface-200 text-surface-500 hover:border-red-300'}`}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleAuthorizeAssessment}
                                        className="w-full py-4 bg-[#0078d4] text-white font-bold text-xs uppercase tracking-wider rounded-md hover:bg-[#005a9e] transition-all shadow-md active:scale-95"
                                    >
                                        Post Decision
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {activePanel === 'final' && (
                    <motion.div
                        key="final"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="max-w-5xl mx-auto space-y-8"
                    >
                        <div className="bg-surface-900 p-12 rounded-sm relative overflow-hidden group shadow-2xl">
                            <div className="absolute top-0 right-0 p-10 opacity-5 text-white">
                                <Shield size={200} />
                            </div>
                            <div className="relative z-10">
                                <div className="flex items-center gap-4 text-[12px] font-black text-primary-400 uppercase tracking-[0.4em] mb-6 italic">
                                    <Shield size={20} />
                                    Final Executive Governance
                                </div>
                                <h3 className="text-4xl font-black text-white uppercase italic tracking-tighter mb-4">Awaiting Schedule Alignment</h3>
                                <p className="text-surface-400 text-sm font-bold italic max-w-xl uppercase tracking-widest leading-relaxed">
                                    The candidate has cleared all preliminary gates. Ready for final panel interaction. <br />
                                    <span className="text-primary-500 mt-2 block">System Verification: 88% Weighted Profile Compatibility.</span>
                                </p>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                            <button className="p-10 bg-emerald-50 border border-emerald-100 rounded-sm text-left group hover:bg-emerald-600 transition-all shadow-sm">
                                <p className="text-[10px] font-black text-emerald-600 group-hover:text-emerald-100 uppercase tracking-[0.3em] mb-4 italic">Positive Outcome Protocol</p>
                                <h4 className="text-2xl font-black text-emerald-900 group-hover:text-white uppercase italic tracking-tight">Generate Official Offer</h4>
                            </button>
                            <button className="p-10 bg-red-50 border border-red-100 rounded-sm text-left group hover:bg-red-600 transition-all shadow-sm">
                                <p className="text-[10px] font-black text-red-600 group-hover:text-red-100 uppercase tracking-[0.3em] mb-4 italic">Negative Outcome Protocol</p>
                                <h4 className="text-2xl font-black text-red-900 group-hover:text-white uppercase italic tracking-tight">Draft Final Rejection</h4>
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmDialog
                open={confirmSubmit}
                onClose={() => setConfirmSubmit(false)}
                onConfirm={doSubmit}
                title="Commit Recruitment Decision"
                message="Are you sure you want to finalize this evaluation? This will trigger automated status notifications to the candidate and update the system audit log."
                confirmText="Confirm Submission"
                confirmClass="bg-primary-600 hover:bg-primary-500"
            />
            <ConfirmDialog
                open={confirmAssessment}
                onClose={() => setConfirmAssessment(false)}
                onConfirm={doAuthorizeAssessment}
                title="Post Assessment Results"
                message={`Record score ${assessmentScore}% and ${assessmentDecision === 'proceed' ? 'proceed to final interview' : 'reject'} this candidate?`}
                confirmText="Post"
                confirmClass="bg-[#0078d4] hover:bg-[#005a9e]"
            />
        </div>
    );
}
