export type ApplicationStatus =
    | 'APPLIED'
    | 'QUEUE_ASSIGNED'
    | 'INTERVIEW_IN_PROGRESS'
    | 'INITIAL_INTERVIEW'
    | 'ASSESSMENT'
    | 'FINAL_INTERVIEW'
    | 'PASSED'
    | 'FAILED'
    | 'CONDITIONAL'
    | 'WAITLISTED'
    | 'WITHDRAWN'
    | 'NOT_ELIGIBLE_FOR_REHIRE'
    | 'HIRED'
    | 'REJECTED'
    | 'PROMOTION'
    | 'LATERAL_TRANSFER';

export interface WorkExperience {
    company: string;
    position: string;
    duration_from: string;
    duration_to: string;
    description: string;
}

export interface Language {
    language: string;
    proficiency: string;
}

export interface Certification {
    name: string;
    issuer: string;
    date: string;
}

export interface PersonalInfoSheet {
    id: string;
    application_id: string;
    full_name: string;
    birth_date?: string;
    gender?: string;
    civil_status?: string;
    nationality?: string;
    email: string;
    phone?: string;
    current_address?: string;
    permanent_address?: string;
    highest_education?: string;
    school_name?: string;
    degree?: string;
    graduation_year?: number;
    work_experience: WorkExperience[];
    skills: string[];
    languages: Language[];
    certifications: Certification[];
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    emergency_contact_relationship?: string;
}

export interface Application {
    id: string;
    applicant_id: string;
    applicant_name: string;
    applicant_email: string;
    position_id: string;
    position_title: string;
    department: string;
    queue_number?: number;
    queue_type?: 'INITIAL' | 'FINAL';
    current_status: ApplicationStatus;
    resume_url?: string;
    resume_name?: string;
    assigned_recruiter_id?: string;
    assigned_recruiter_name?: string;
    assigned_interview_room_id?: string;
    assigned_interview_room_name?: string;
    applied_at: string;
    approved_at?: string;
    interview_completed_at?: string;
    hired_at?: string;
    updated_at: string;
    assessment_score?: number;
    interview_notes?: string;
    final_interview_notes?: string;
    interview_room?: string;
    interviewer_name?: string;
    interview_grading?: Record<string, number>;
    pis?: PersonalInfoSheet;
}

export interface StatusHistoryEntry {
    id: string;
    application_id: string;
    from_status?: ApplicationStatus;
    to_status: ApplicationStatus;
    changed_by?: string | null;
    notes?: string;
    changed_at: string;
}
