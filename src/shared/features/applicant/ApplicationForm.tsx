import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { PositionService } from '@/shared/services/PositionService';
import { NotificationService } from '@/shared/services/NotificationService';
import { ApplicationService } from '@/shared/services/ApplicationService';
import { useToast } from '@/components/common/Toast';
import { Upload, Plus, X, Search, Users, ChevronRight, Shield, ArrowRight, CheckCircle2, Info, GraduationCap, Briefcase, Phone, User as UserIcon, MapPin, AlertCircle } from 'lucide-react';
import { EDUCATION_LEVELS, CIVIL_STATUS_OPTIONS, GENDER_OPTIONS, cn } from '@/utils/formatters';
import { motion } from 'framer-motion';
import { ConfirmDialog } from '@/components/common/Modal';

export function ApplicationForm() {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const { success, error } = useToast();
    const location = useLocation();

    const [openPositions, setOpenPositions] = useState<any[]>([]);
    const [activeApp, setActiveApp] = useState<any | null>(null);

    const [step, setStep] = useState(1);
    const [isApplying, setIsApplying] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [resumeFile, setResumeFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [, forceUpdate] = useState(0);
    const fileRef = useRef<HTMLInputElement>(null);

    // New states for refactored flow
    const [selectedPosition, setSelectedPosition] = useState<any>(null);
    const [showSelectionConfirm, setShowSelectionConfirm] = useState(false);
    const [showActiveAppNotice, setShowActiveAppNotice] = useState(false);

    const [form, setForm] = useState({
        position_id: '',
        full_name: user?.full_name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        birth_date: '',
        gender: '',
        civil_status: '',
        nationality: '',
        current_address: '',
        permanent_address: '',
        highest_education: '',
        school_name: '',
        degree: '',
        graduation_year: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        emergency_contact_relationship: '',
    });

    const [workExperience, setWorkExperience] = useState([{ company: '', position: '', duration_from: '', duration_to: '', description: '' }]);

    useEffect(() => {
        // Load positions
        PositionService.getAllOpen().then(pos => {
            setOpenPositions(pos);
        });

        // Load active application
        if (user) {
            ApplicationService.getMyJourney(user.id).then(apps => {
                const active = apps.find((a: any) =>
                    !['WITHDRAWN', 'FAILED', 'REJECTED', 'HIRED'].includes(a.current_status)
                );
                setActiveApp(active || null);
            });
        }

        const params = new URLSearchParams(location.search);
        const pid = params.get('position_id');
        if (pid) {
            // Need to wait for positions to load or fetch specifically
            PositionService.getAll().then(posList => {
                const pos = posList.find(p => p.id === pid);
                if (pos) {
                    setSelectedPosition(pos);
                    // activeApp might not be loaded yet, so handle in another useEffect or here
                    if (user) {
                        ApplicationService.getMyJourney(user.id).then(apps => {
                            const active = apps.find((a: any) => !['WITHDRAWN', 'FAILED', 'REJECTED', 'HIRED'].includes(a.current_status));
                            if (active) {
                                setShowActiveAppNotice(true);
                            } else {
                                setForm(f => ({ ...f, position_id: pos.id }));
                                setStep(1);
                                setIsApplying(true);
                            }
                        });
                    }
                }
            });
        }
    }, [location.search, user?.id]);

    const handleCancelApplication = async () => {
        if (!activeApp) return;

        try {
            await ApplicationService.updateStatus({
                id: activeApp.id,
                fromStatus: activeApp.current_status,
                toStatus: 'WITHDRAWN',
                changedByName: user?.full_name || 'System',
                reason: 'Withdrawn by applicant',
                patch: { updated_at: new Date().toISOString() }
            });

            await NotificationService.notify(
                'recruiter-admin', // Should find actual recruiter or send to all recruiters
                'Application Withdrawn',
                `${user?.full_name} has withdrawn their application for ${activeApp.position_title}.`,
                'status_change'
            );

            success('Application Withdrawn', 'Your application has been successfully cancelled.');
            setIsApplying(false);
            setStep(1);
            setActiveApp(null);
            forceUpdate(prev => prev + 1);
        } catch (err) {
            console.error('Failed to withdraw application:', err);
            error('Withdrawal Failed', 'Could not withdraw your current application.');
        }
    };

    const handleWithdrawAndApply = async () => {
        await handleCancelApplication();
        // Proceed with new application
        if (selectedPosition) {
            setForm(f => ({ ...f, position_id: selectedPosition.id }));
            setStep(1); // Start at Personal Information (Step 1 of 3)
            setIsApplying(true);
            setShowActiveAppNotice(false);
        }
    };

    const handleConfirmSelection = () => {
        setShowSelectionConfirm(false);
        if (activeApp) {
            setShowActiveAppNotice(true);
        } else {
            // Proceed straight to PIS form
            if (selectedPosition) {
                setForm(f => ({ ...f, position_id: selectedPosition.id }));
                setStep(1); // Start at Personal Information (Step 1 of 3)
                setIsApplying(true);
            }
        }
    };

    const handleSubmit = async () => {
        if (!form.position_id) { error('Position Required', 'Please select a job position.'); return; }
        if (!form.full_name || !form.email) { error('Missing Info', 'Please fill all required fields.'); return; }
        if (!resumeFile) { error('Resume Required', 'Please upload your resume (PDF or DOCX).'); return; }

        const position = openPositions.find(p => p.id === form.position_id);
        setIsSubmitting(true);

        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64String = reader.result as string;
            const payload = {
                applicant_id: user!.id,
                applicant_name: form.full_name,
                applicant_email: form.email,
                position: position!,
                resume_base64: base64String,
                resume_name: resumeFile.name,
                pis: { ...form, work_experience: workExperience }
            };
            try {
                if (position) {
                    await ApplicationService.submit(payload);
                }
                setSubmitted(true);
                success('Application Submitted!', 'Your application is now under recruiter review.');
            } catch (err: any) {
                console.error('Submission error:', err);
                error('Submission Failed', err.message || 'There was an error submitting your application. Please try again.');
            } finally {
                setIsSubmitting(false);
            }
        };
        reader.onerror = () => {
            setIsSubmitting(false);
            error('File Error', 'Could not read the file. Please try again.');
        };
        reader.readAsDataURL(resumeFile);
    };

    if (submitted) {
        return (
            <div className="py-12 flex items-center justify-center animate-fade-in">
                <div className="bg-white border border-surface-200 p-12 text-center rounded-sm max-w-xl shadow-sm">
                    <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 size={40} />
                    </div>
                    <h2 className="text-2xl font-bold text-surface-900 mb-4">Application Submitted!</h2>
                    <p className="text-surface-600 mb-8 font-medium">Your application has been successfully recorded. Our recruitment team will review your profile and update you on the progress.</p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <button
                            onClick={() => navigate('/applicant/applications')}
                            className="w-full sm:w-auto px-10 py-3 bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold rounded-sm shadow-sm transition-all"
                        >
                            View Submission History
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (isApplying) {
        return (
            <div className="space-y-8 animate-fade-in pb-12">
                {/* Stepper Header */}
                <div className="bg-white border border-surface-200 rounded-sm p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-primary-50 rounded-sm flex items-center justify-center text-primary-600 font-bold border border-primary-100">
                                {step}
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-surface-900 leading-tight">
                                    {['Personal Information', 'Work Experience', 'Document Upload'][step - 1]}
                                </h2>
                                <p className="text-xs font-semibold text-surface-400 uppercase tracking-widest mt-0.5">Step {step} of 3</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="hidden md:flex items-center gap-2 mr-4">
                                {[1, 2, 3].map(s => (
                                    <div key={s} className={cn(
                                        "h-1.5 w-8 rounded-full transition-all duration-300",
                                        s === step ? "bg-primary-600 w-12" : (s < step ? "bg-emerald-500" : "bg-surface-200")
                                    )} />
                                ))}
                            </div>
                            <button
                                onClick={() => setIsApplying(false)}
                                className="px-4 py-2 border border-surface-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200 rounded-sm text-xs font-bold transition-all flex items-center gap-2"
                            >
                                <X size={14} /> Abort
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid lg:grid-cols-12 gap-8">
                    {/* Form Column */}
                    <div className="lg:col-span-8">
                        <div className="bg-white border border-surface-200 rounded-sm p-8 shadow-sm">
                            {step === 1 && (
                                <div className="space-y-8">
                                    <div className="flex items-center gap-3 mb-6">
                                        <UserIcon size={20} className="text-primary-600" />
                                        <h3 className="text-md font-bold text-surface-800">Basic Information</h3>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <FormField label="Full Name" value={form.full_name} onChange={v => setForm(f => ({ ...f, full_name: v }))} />
                                        <FormField label="Email Address" type="email" value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} />
                                        <FormField label="Phone Number" value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} />
                                        <FormField label="Date of Birth" type="date" value={form.birth_date} onChange={v => setForm(f => ({ ...f, birth_date: v }))} />
                                        <FormSelect label="Gender" value={form.gender} onChange={v => setForm(f => ({ ...f, gender: v }))} options={GENDER_OPTIONS} />
                                        <FormSelect label="Civil Status" value={form.civil_status} onChange={v => setForm(f => ({ ...f, civil_status: v }))} options={CIVIL_STATUS_OPTIONS} />
                                        <FormField label="Nationality" value={form.nationality} onChange={v => setForm(f => ({ ...f, nationality: v }))} />
                                    </div>
                                    <div className="grid grid-cols-1 gap-6">
                                        <FormField label="Current Address" value={form.current_address} onChange={v => setForm(f => ({ ...f, current_address: v }))} textarea />
                                    </div>
                                    <div className="pt-8 border-t border-surface-100 mt-8">
                                        <div className="flex items-center gap-3 mb-6">
                                            <Phone size={18} className="text-primary-600" />
                                            <h3 className="text-sm font-bold text-surface-800">Emergency Contact</h3>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                            <FormField label="Contact Name" value={form.emergency_contact_name} onChange={v => setForm(f => ({ ...f, emergency_contact_name: v }))} />
                                            <FormField label="Relationship" value={form.emergency_contact_relationship} onChange={v => setForm(f => ({ ...f, emergency_contact_relationship: v }))} />
                                            <FormField label="Phone Number" value={form.emergency_contact_phone} onChange={v => setForm(f => ({ ...f, emergency_contact_phone: v }))} />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-10">
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3">
                                            <GraduationCap size={20} className="text-primary-600" />
                                            <h3 className="text-md font-bold text-surface-800">Educational Background</h3>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            <FormSelect label="Highest Education" value={form.highest_education} onChange={v => setForm(f => ({ ...f, highest_education: v }))} options={EDUCATION_LEVELS} />
                                            <FormField label="School/University Name" value={form.school_name} onChange={v => setForm(f => ({ ...f, school_name: v }))} />
                                            <FormField label="Degree/Course" value={form.degree} onChange={v => setForm(f => ({ ...f, degree: v }))} />
                                            <FormField label="Graduation Year" type="number" value={form.graduation_year} onChange={v => setForm(f => ({ ...f, graduation_year: v }))} />
                                        </div>
                                    </div>

                                    <div className="pt-8 border-t border-surface-100">
                                        <div className="flex items-center justify-between mb-8">
                                            <div className="flex items-center gap-3">
                                                <Briefcase size={20} className="text-primary-600" />
                                                <h3 className="text-md font-bold text-surface-800">Employment History</h3>
                                            </div>
                                            <button type="button" onClick={() => setWorkExperience(w => [...w, { company: '', position: '', duration_from: '', duration_to: '', description: '' }])}
                                                className="px-4 py-2 bg-primary-50 text-primary-600 text-xs font-bold rounded-sm border border-primary-100 hover:bg-primary-600 hover:text-white transition-all flex items-center gap-2">
                                                <Plus size={14} /> Add Experience
                                            </button>
                                        </div>
                                        <div className="space-y-6">
                                            {workExperience.map((exp, i) => (
                                                <div key={i} className="p-6 bg-surface-50 border border-surface-200 rounded-sm relative group shadow-sm">
                                                    <button type="button" onClick={() => setWorkExperience(w => w.filter((_, idx) => idx !== i))}
                                                        className="absolute top-4 right-4 text-surface-400 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100 p-2">
                                                        <X size={16} />
                                                    </button>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                                                        <FormField label="Company Name" value={exp.company} onChange={v => setWorkExperience(w => w.map((e, idx) => idx === i ? { ...e, company: v } : e))} />
                                                        <FormField label="Postion/Role" value={exp.position} onChange={v => setWorkExperience(w => w.map((e, idx) => idx === i ? { ...e, position: v } : e))} />
                                                        <FormField label="Started On" value={exp.duration_from} onChange={v => setWorkExperience(w => w.map((e, idx) => idx === i ? { ...e, duration_from: v } : e))} />
                                                        <FormField label="Ended On" value={exp.duration_to} onChange={v => setWorkExperience(w => w.map((e, idx) => idx === i ? { ...e, duration_to: v } : e))} />
                                                    </div>
                                                    <FormField label="Job Responsibilities" value={exp.description} onChange={v => setWorkExperience(w => w.map((e, idx) => idx === i ? { ...e, description: v } : e))} textarea />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {step === 3 && (
                                <div className="space-y-8">
                                    <div className="flex items-center gap-3 mb-6">
                                        <Upload size={20} className="text-primary-600" />
                                        <h3 className="text-md font-bold text-surface-800">Resume Submission</h3>
                                    </div>
                                    <div
                                        onClick={() => !isUploading && fileRef.current?.click()}
                                        className={cn(
                                            "border-2 border-dashed p-12 text-center cursor-pointer transition-all rounded-sm bg-surface-50 hover:bg-white group",
                                            resumeFile ? "border-emerald-500 bg-emerald-50/20" : "border-surface-200 hover:border-primary-500"
                                        )}
                                    >
                                        {isUploading ? (
                                            <div className="flex flex-col items-center">
                                                <div className="w-12 h-12 border-3 border-primary-100 border-t-primary-600 rounded-full animate-spin mb-4" />
                                                <p className="text-sm font-bold text-surface-700">Analyzing Document...</p>
                                                <div className="w-48 h-1 bg-surface-200 rounded-full mt-4 overflow-hidden">
                                                    <motion.div className="h-full bg-primary-600" initial={{ width: 0 }} animate={{ width: `${uploadProgress}%` }} />
                                                </div>
                                            </div>
                                        ) : resumeFile ? (
                                            <div className="animate-fade-in">
                                                <CheckCircle2 size={40} className="mx-auto mb-4 text-emerald-500" />
                                                <p className="text-sm font-bold text-surface-900">{resumeFile.name}</p>
                                                <p className="text-xs font-semibold text-emerald-600 mt-1 uppercase tracking-wider">File Verified & Ready</p>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="w-16 h-16 bg-white border border-surface-200 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-50 transition-colors">
                                                    <Upload size={24} className="text-surface-400 group-hover:text-primary-600" />
                                                </div>
                                                <p className="text-base font-bold text-surface-900">Upload your Resume</p>
                                                <p className="text-xs font-semibold text-surface-400 mt-2 uppercase tracking-widest">PDF or DOCX files supported (Max 5MB)</p>
                                            </>
                                        )}
                                    </div>
                                    <input ref={fileRef} type="file" accept=".pdf,.docx" className="hidden"
                                        onChange={e => {
                                            const f = e.target.files?.[0];
                                            if (!f) return;
                                            if (f.size > 5 * 1024 * 1024) { error('File Too Large', 'Maximum file size is 5MB.'); return; }
                                            setIsUploading(true);
                                            setUploadProgress(0);
                                            const reader = new FileReader();
                                            reader.onprogress = (ev) => ev.lengthComputable && setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
                                            reader.onload = () => setTimeout(() => { setResumeFile(f); setIsUploading(false); success('Upload Finished', 'File has been processed.'); }, 800);
                                            reader.readAsDataURL(f);
                                        }} />

                                    <div className="bg-surface-50 border border-surface-200 p-6 rounded-sm">
                                        <h4 className="text-xs font-bold text-surface-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <Info size={14} /> Submission Summary
                                        </h4>
                                        <div className="grid grid-cols-2 gap-y-4 gap-x-12 text-sm">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[10px] font-bold text-surface-400 uppercase">Target Role</span>
                                                <span className="font-bold text-surface-800">{openPositions.find(p => p.id === form.position_id)?.title || 'Not Selected'}</span>
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[10px] font-bold text-surface-400 uppercase">Applicant Name</span>
                                                <span className="font-bold text-surface-800">{form.full_name}</span>
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[10px] font-bold text-surface-400 uppercase">Email Contact</span>
                                                <span className="font-bold text-surface-800">{form.email}</span>
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[10px] font-bold text-surface-400 uppercase">Verification Level</span>
                                                <span className="font-bold text-emerald-600 flex items-center gap-1">
                                                    <Shield size={12} /> Ready for Review
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="mt-12 flex items-center justify-between pt-8 border-t border-surface-100">
                                <button type="button" onClick={() => step === 1 ? setIsApplying(false) : setStep(s => s - 1)}
                                    className="px-6 py-2.5 text-xs font-bold text-surface-500 hover:text-surface-900 border border-surface-200 bg-white rounded-sm transition-all flex items-center gap-2"
                                >
                                    {step === 1 ? 'Cancel' : 'Go Back'}
                                </button>
                                <button
                                    onClick={step === 3 ? handleSubmit : () => setStep(s => s + 1)}
                                    disabled={step === 3 && isSubmitting}
                                    className="px-10 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold rounded-sm shadow-sm transition-all active:scale-95 flex items-center gap-2"
                                >
                                    {step === 3 && isSubmitting
                                        ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting...</>
                                        : <>{step === 3 ? 'Submit Application' : 'Continue'} <ArrowRight size={14} /></>
                                    }
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar Stats */}
                    <div className="lg:col-span-4 space-y-6">
                        <div className="bg-surface-900 text-white p-6 rounded-sm shadow-lg relative overflow-hidden">
                            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-primary-400 mb-4 border-b border-white/10 pb-4">Application Progress</h3>
                            <div className="space-y-4">
                                <p className="text-4xl font-bold tracking-tight">Step 0{step}</p>
                                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest leading-relaxed">
                                    Please ensure all data matches your legal identification documents. Verified profiles are processed faster by our team.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex items-center justify-between pb-6 border-b border-surface-200">
                <h2 className="text-xl font-bold text-surface-800 flex items-center gap-3">
                    <Briefcase size={20} className="text-primary-600" />
                    Open Career Opportunities
                </h2>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Hiring Active</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {openPositions.length === 0 ? (
                    <div className="col-span-full py-20 text-center bg-surface-50 border border-dashed border-surface-200 rounded-sm">
                        <Search size={40} className="mx-auto text-surface-300 mb-4" />
                        <p className="text-lg font-bold text-surface-800">No open roles found</p>
                        <p className="text-xs font-medium text-surface-500">Please check back later for new opportunities.</p>
                    </div>
                ) : (
                    openPositions.map(pos => (
                        <div key={pos.id} className="bg-white border border-surface-200 p-8 rounded-sm shadow-sm hover:border-primary-500 hover:shadow-md transition-all group flex flex-col h-full">
                            <div className="mb-6 flex-1">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="px-2.5 py-0.5 bg-surface-50 text-surface-600 text-[10px] font-bold uppercase tracking-widest rounded-sm border border-surface-100">{pos.department}</span>
                                    <span className="text-[10px] font-bold text-emerald-600 uppercase flex items-center gap-1.5">
                                        <Users size={12} /> {pos.remaining_slots} slots left
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-surface-900 group-hover:text-primary-600 transition-colors mb-2">{pos.title}</h3>
                                <div className="flex flex-wrap items-center gap-y-2 gap-x-4 mb-4">
                                    <span className="text-xs font-bold text-surface-500 flex items-center gap-1.5"><MapPin size={12} className="text-primary-500" /> {pos.location}</span>
                                    <span className="text-xs font-bold text-surface-400">•</span>
                                    <span className="text-xs font-bold text-surface-500">{pos.employment_type} ({pos.work_arrangement})</span>
                                </div>
                                <p className="text-sm text-surface-600 line-clamp-3 font-medium border-l-2 border-surface-100 pl-4 py-1 italic">{pos.description}</p>
                            </div>

                            <div className="flex items-center justify-between pt-6 border-t border-surface-100 mt-auto">
                                <div className="text-[9px] font-bold text-surface-400 uppercase tracking-widest">
                                    {pos.applicant_count || 0} SECTOR APPLICATIONS
                                </div>
                                <button
                                    onClick={() => {
                                        setSelectedPosition(pos);
                                        setShowSelectionConfirm(true);
                                    }}
                                    className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-sm shadow-sm active:scale-95 transition-all flex items-center gap-2 group/btn"
                                >
                                    Apply Now <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Selection Confirmation Modal */}
            <ConfirmDialog
                open={showSelectionConfirm}
                onClose={() => setShowSelectionConfirm(false)}
                onConfirm={handleConfirmSelection}
                title="Confirm Position Selection"
                message={`Are you sure you want to apply for the ${selectedPosition?.title} position?`}
                confirmText="Yes, Proceed"
                confirmClass="bg-primary-600 hover:bg-primary-500"
            />

            {/* Active Application Notice Modal */}
            <ConfirmDialog
                open={showActiveAppNotice}
                onClose={() => setShowActiveAppNotice(false)}
                onConfirm={handleWithdrawAndApply}
                title="Active Application Detected"
                confirmText="Abort Previous & Proceed"
                confirmClass="bg-red-600 hover:bg-red-500"
            >
                <div className="space-y-4">
                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-sm">
                        <div className="flex gap-3">
                            <AlertCircle className="text-amber-600 shrink-0" size={20} />
                            <div>
                                <p className="text-sm font-bold text-amber-900 italic">Attention</p>
                                <p className="text-xs text-amber-700 font-medium leading-relaxed mt-1">
                                    You are currently applied to <strong>{activeApp?.position_title}</strong> ({activeApp?.department}).
                                    Applying for a new position will automatically withdraw your current application.
                                </p>
                            </div>
                        </div>
                    </div>
                    <p className="text-xs text-surface-500 font-bold italic uppercase tracking-wider">
                        Do you wish to abort your current application and proceed with {selectedPosition?.title}?
                    </p>
                </div>
            </ConfirmDialog>
        </div>
    );
}

// ─── HELPER COMPONENTS ───────────────────────────────────────────

function FormField({ label, value, onChange, type = 'text', textarea = false }: {
    label: string; value: string; onChange: (v: string) => void; type?: string; textarea?: boolean;
}) {
    const cls = "w-full px-4 py-2.5 bg-white border border-surface-200 text-sm text-surface-900 font-medium placeholder-surface-300 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/10 transition-all rounded-sm shadow-sm";
    return (
        <div className="space-y-2">
            {label && <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest ml-1">{label}</label>}
            {textarea
                ? <textarea value={value} onChange={e => onChange(e.target.value)} className={`${cls} resize-none h-32`} />
                : <input type={type} value={value} onChange={e => onChange(e.target.value)} className={cls} />
            }
        </div>
    );
}

function FormSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
    return (
        <div className="space-y-2">
            {label && <label className="block text-[10px] font-bold text-surface-500 uppercase tracking-widest ml-1">{label}</label>}
            <div className="relative">
                <select value={value} onChange={e => onChange(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-surface-200 text-sm text-surface-900 font-bold focus:outline-none focus:border-primary-500 transition-all rounded-sm shadow-sm opacity-90 hover:opacity-100 cursor-pointer appearance-none">
                    <option value="">Select Option</option>
                    {options.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-surface-400">
                    <ChevronRight size={14} className="rotate-90" />
                </div>
            </div>
        </div>
    );
}
