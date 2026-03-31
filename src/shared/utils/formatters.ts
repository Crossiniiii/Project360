import { ApplicationStatus } from '@/shared/types';

export function formatQueueNumber(n: number): string {
    return `Q${String(n).padStart(3, '0')}`;
}

export function formatDate(iso: string): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}

export function generateDailyData(days: number = 30) {
    const data = [];
    for (let i = days; i > 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        data.push({
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            applications: Math.floor(Math.random() * 30),
            interviews: Math.floor(Math.random() * 20),
            hired: Math.floor(Math.random() * 10),
        });
    }
    return data;
}

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
    APPLIED: 'Application',
    QUEUE_ASSIGNED: 'Queue Assigned',
    INTERVIEW_IN_PROGRESS: 'Interview in Progress',
    INITIAL_INTERVIEW: 'Initial Interview',
    ASSESSMENT: 'Assessment',
    FINAL_INTERVIEW: 'Final Interview',
    PASSED: 'Passed',
    FAILED: 'Failed',
    CONDITIONAL: 'Conditional',
    WAITLISTED: 'Waitlisted',
    WITHDRAWN: 'Withdrawn',
    NOT_ELIGIBLE_FOR_REHIRE: 'Not Eligible for Rehire',
    HIRED: 'Hired',
    REJECTED: 'Rejected',
    PROMOTION: 'Promotion',
    LATERAL_TRANSFER: 'Lateral Transfer',
};

export const STATUS_CSS: Record<ApplicationStatus, string> = {
    APPLIED: 'status-applied',
    QUEUE_ASSIGNED: 'status-queued',
    INTERVIEW_IN_PROGRESS: 'status-initial',
    INITIAL_INTERVIEW: 'status-initial',
    ASSESSMENT: 'status-assessment',
    FINAL_INTERVIEW: 'status-final',
    PASSED: 'status-passed',
    FAILED: 'status-failed',
    CONDITIONAL: 'status-conditional',
    WAITLISTED: 'status-waitlisted',
    WITHDRAWN: 'status-withdrawn',
    NOT_ELIGIBLE_FOR_REHIRE: 'status-not_eligible_for_rehire',
    HIRED: 'status-hired',
    REJECTED: 'status-rejected',
    PROMOTION: 'status-promotion',
    LATERAL_TRANSFER: 'status-lateral_transfer',
};

export function getStatusClass(status: ApplicationStatus): string {
    return `badge ${STATUS_CSS[status] || 'status-applied'}`;
}

export function cn(...classes: (string | undefined | null | false)[]): string {
    return classes.filter(Boolean).join(' ');
}

export const EDUCATION_LEVELS = [
    'High School Diploma', 'Associate Degree', "Bachelor's Degree", "Master's Degree", 'Doctoral Degree', 'Vocational/Technical', 'Some College', 'Other'
];

export const CIVIL_STATUS_OPTIONS = ['Single', 'Married', 'Widowed', 'Separated', 'Divorced'];

export const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

export const PROFICIENCY_LEVELS = ['Basic', 'Conversational', 'Proficient', 'Fluent', 'Native'];

export const DEPARTMENT_OPTIONS = ['Engineering', 'Human Resources', 'Marketing', 'Sales', 'Operations', 'Finance', 'Product', 'Analytics', 'Legal', 'Customer Success'];
