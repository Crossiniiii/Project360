import type { SystemSetting } from '@/shared/types';

// Demo credentials for development/testing
export const DEMO_CREDENTIALS = [
    { role: 'admin', email: 'admin@cp360.com', password: 'password123' },
    { role: 'recruiter', email: 'recruiter@cp360.com', password: 'password123' },
    { role: 'applicant', email: 'applicant@cp360.com', password: 'password123' }
] as Array<{ role: string; email: string; password: string }>;

// Default system settings for initialization
export const DEFAULT_SETTINGS: SystemSetting[] = [
    { id: 's1', setting_key: 'max_queue_per_day', setting_value: '50', setting_type: 'number', description: 'Maximum number of queue slots available per day.' },
    { id: 's2', setting_key: 'auto_assign_recruiter', setting_value: 'true', setting_type: 'boolean', description: 'Automatically assign a recruiter to new applications.' },
    { id: 's3', setting_key: 'interview_duration_minutes', setting_value: '30', setting_type: 'number', description: 'Default duration for each interview session in minutes.' },
    { id: 's4', setting_key: 'allow_walk_in_applicants', setting_value: 'false', setting_type: 'boolean', description: 'Allow walk-in applicants to register directly at the venue.' },
    { id: 's5', setting_key: 'require_assessment_before_final', setting_value: 'true', setting_type: 'boolean', description: 'Require candidates to pass assessment before final interview.' },
    { id: 's6', setting_key: 'notification_email_enabled', setting_value: 'true', setting_type: 'boolean', description: 'Send email notifications for status changes.' },
    { id: 's7', setting_key: 'data_retention_days', setting_value: '365', setting_type: 'number', description: 'Number of days to retain applicant data before archival.' },
    { id: 's8', setting_key: 'company_name', setting_value: 'Recruitment360', setting_type: 'string', description: 'Organization name displayed across the system.' },
];
