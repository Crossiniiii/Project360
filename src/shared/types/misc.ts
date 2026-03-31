export type NotificationType =
    | 'queue_assigned'
    | 'interview_call'
    | 'status_change'
    | 'recruiter_message'
    | 'final_interview_scheduled'
    | 'hiring_decision'
    | 'missing_documents'
    | 'new_application'
    | 'position_closed'
    | 'system_announcement';

export interface Notification {
    id: string;
    user_id: string;
    type: NotificationType; // Changed from notification_type to match database
    title: string;
    message: string;
    link?: string;
    is_read: boolean;
    created_at: string;
    read_at?: string;
}

export interface AuditLog {
    id: string;
    user_id?: string;
    user_name?: string;
    user_role?: string;
    action: string;
    resource_type?: string;
    resource_id?: string;
    ip_address?: string;
    details?: Record<string, unknown>;
    success: boolean;
    created_at: string;
}

export interface InterviewQuestion {
    id: string;
    question_type: 'initial' | 'final';
    question_text: string;
    answer_type: 'text' | 'rating' | 'multiple_choice' | 'yes_no' | 'date';
    options?: string[];
    max_length?: number;
    is_required: boolean;
    question_order: number;
    is_active: boolean;
}

export interface InterviewRoom {
    id: string;
    room_number: string;
    name?: string;
    status: 'AVAILABLE' | 'OCCUPIED' | 'INACTIVE';
    current_application_id?: string;
    current_applicant_name?: string;
    occupied_since?: string;
    is_active: boolean;
}

export interface SystemSetting {
    id: string;
    setting_key: string;
    setting_value: string;
    setting_type: 'string' | 'number' | 'boolean' | 'json';
    description: string;
}
