// Database type definitions for Supabase
// Generated based on the database schema

export interface Database {
    public: {
        Tables: {
            users: {
                Row: {
                    id: string;
                    email: string;
                    full_name: string;
                    phone: string | null;
                    role: 'applicant' | 'recruiter' | 'admin';
                    department: string | null;
                    is_active: boolean;
                    created_at: string;
                    updated_at: string;
                    last_login: string | null;
                    failed_login_attempts: number;
                    account_locked_until: string | null;
                    email_verified: boolean;
                };
                Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at'>>;
            };
            positions: {
                Row: {
                    id: string;
                    title: string;
                    department: string;
                    description: string | null;
                    qualifications: string | null;
                    hiring_quota: number;
                    current_hired: number;
                    remaining_slots: number;
                    status: 'OPEN' | 'CLOSED';
                    employment_type: 'Full-time' | 'Part-time' | 'Contract';
                    location: string;
                    work_arrangement: 'Remote' | 'Onsite' | 'Hybrid';
                    created_at: string;
                    created_by: string | null;
                    closed_date: string | null;
                    applicant_count: number;
                };
                Insert: Omit<Database['public']['Tables']['positions']['Row'], 'id' | 'created_at'>;
                Update: Partial<Omit<Database['public']['Tables']['positions']['Row'], 'id' | 'created_at'>>;
            };
            applications: {
                Row: {
                    id: string;
                    applicant_id: string;
                    applicant_name: string;
                    applicant_email: string;
                    position_id: string;
                    position_title: string;
                    department: string;
                    queue_number: number | null;
                    queue_type: 'INITIAL' | 'FINAL' | null;
                    current_status: 'APPLIED' | 'QUEUE_ASSIGNED' | 'INTERVIEW_IN_PROGRESS' | 'INITIAL_INTERVIEW' | 'ASSESSMENT' | 'FINAL_INTERVIEW' | 'PASSED' | 'FAILED' | 'CONDITIONAL' | 'WAITLISTED' | 'WITHDRAWN' | 'NOT_ELIGIBLE_FOR_REHIRE' | 'HIRED' | 'REJECTED' | 'PROMOTION' | 'LATERAL_TRANSFER';
                    resume_url: string | null;
                    resume_name: string | null;
                    assigned_recruiter_id: string | null;
                    assigned_recruiter_name: string | null;
                    assigned_interview_room_id: string | null;
                    assigned_interview_room_name: string | null;
                    applied_at: string;
                    approved_at: string | null;
                    interview_completed_at: string | null;
                    hired_at: string | null;
                    updated_at: string;
                    assessment_score: number | null;
                    interview_notes: string | null;
                    final_interview_notes: string | null;
                    interview_room: string | null;
                    interviewer_name: string | null;
                    interview_grading: Record<string, number> | null;
                    pis: Record<string, any> | null;
                };
                Insert: Omit<Database['public']['Tables']['applications']['Row'], 'id' | 'applied_at' | 'updated_at'>;
                Update: Partial<Omit<Database['public']['Tables']['applications']['Row'], 'id' | 'applied_at'>>;
            };
            status_history: {
                Row: {
                    id: string;
                    application_id: string;
                    from_status: 'APPLIED' | 'QUEUE_ASSIGNED' | 'INTERVIEW_IN_PROGRESS' | 'INITIAL_INTERVIEW' | 'ASSESSMENT' | 'FINAL_INTERVIEW' | 'PASSED' | 'FAILED' | 'CONDITIONAL' | 'WAITLISTED' | 'WITHDRAWN' | 'NOT_ELIGIBLE_FOR_REHIRE' | 'HIRED' | 'REJECTED' | 'PROMOTION' | 'LATERAL_TRANSFER' | null;
                    to_status: 'APPLIED' | 'QUEUE_ASSIGNED' | 'INTERVIEW_IN_PROGRESS' | 'INITIAL_INTERVIEW' | 'ASSESSMENT' | 'FINAL_INTERVIEW' | 'PASSED' | 'FAILED' | 'CONDITIONAL' | 'WAITLISTED' | 'WITHDRAWN' | 'NOT_ELIGIBLE_FOR_REHIRE' | 'HIRED' | 'REJECTED' | 'PROMOTION' | 'LATERAL_TRANSFER';
                    changed_at: string;
                    changed_by: string | null;
                    notes: string | null;
                };
                Insert: Omit<Database['public']['Tables']['status_history']['Row'], 'id' | 'changed_at'>;
                Update: Partial<Omit<Database['public']['Tables']['status_history']['Row'], 'id' | 'changed_at'>>;
            };
            queue: {
                Row: {
                    id: string;
                    application_id: string;
                    queue_date: string;
                    queue_number: number;
                    queue_type: 'INITIAL' | 'FINAL';
                    status: 'waiting' | 'calling' | 'interviewing' | 'completed' | 'skipped';
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['queue']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Omit<Database['public']['Tables']['queue']['Row'], 'id' | 'created_at' | 'updated_at'>>;
            };
            notifications: {
                Row: {
                    id: string;
                    user_id: string;
                    title: string;
                    message: string;
                    type: 'info' | 'success' | 'warning' | 'error';
                    is_read: boolean;
                    created_at: string;
                    read_at: string | null;
                    metadata: Record<string, any> | null;
                };
                Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'>;
                Update: Partial<Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'>>;
            };
            interview_rooms: {
                Row: {
                    id: string;
                    name: string;
                    location: string | null;
                    capacity: number;
                    equipment: Record<string, any> | null;
                    is_active: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['interview_rooms']['Row'], 'id' | 'created_at' | 'updated_at'>;
                Update: Partial<Omit<Database['public']['Tables']['interview_rooms']['Row'], 'id' | 'created_at' | 'updated_at'>>;
            };
            audit_logs: {
                Row: {
                    id: string;
                    user_id: string | null;
                    action: string;
                    resource_type: string | null;
                    resource_id: string | null;
                    old_values: Record<string, any> | null;
                    new_values: Record<string, any> | null;
                    ip_address: string | null;
                    user_agent: string | null;
                    created_at: string;
                };
                Insert: Omit<Database['public']['Tables']['audit_logs']['Row'], 'id' | 'created_at'>;
                Update: Partial<Omit<Database['public']['Tables']['audit_logs']['Row'], 'id' | 'created_at'>>;
            };
            interview_questions: {
                Row: {
                    id: string;
                    question: string;
                    category: string | null;
                    difficulty: 'easy' | 'medium' | 'hard';
                    type: 'general' | 'technical' | 'behavioral' | 'situational';
                    position_id: string | null;
                    created_by: string | null;
                    created_at: string;
                    is_active: boolean;
                };
                Insert: Omit<Database['public']['Tables']['interview_questions']['Row'], 'id' | 'created_at'>;
                Update: Partial<Omit<Database['public']['Tables']['interview_questions']['Row'], 'id' | 'created_at'>>;
            };
            system_settings: {
                Row: {
                    id: string;
                    setting_key: string;
                    setting_value: string | null;
                    setting_type: 'string' | 'number' | 'boolean' | 'json';
                    description: string | null;
                    updated_by: string | null;
                    updated_at: string;
                };
                Insert: Omit<Database['public']['Tables']['system_settings']['Row'], 'id' | 'updated_at'>;
                Update: Partial<Omit<Database['public']['Tables']['system_settings']['Row'], 'id' | 'updated_at'>>;
            };
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            [_ in never]: never;
        };
        Enums: {
            [_ in never]: never;
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
}
