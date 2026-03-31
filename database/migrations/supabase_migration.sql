-- Recruitment360 Database Schema for Supabase
-- Migration from Firestore to PostgreSQL

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users Table
CREATE TABLE users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone VARCHAR(50),
    role TEXT NOT NULL CHECK (role IN ('applicant', 'recruiter', 'admin')),
    department TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    failed_login_attempts INTEGER DEFAULT 0,
    account_locked_until TIMESTAMP WITH TIME ZONE,
    email_verified BOOLEAN DEFAULT true
);

-- Positions Table
CREATE TABLE positions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    department TEXT NOT NULL,
    description TEXT,
    qualifications TEXT,
    hiring_quota INTEGER DEFAULT 0,
    current_hired INTEGER DEFAULT 0,
    remaining_slots INTEGER DEFAULT 0,
    status TEXT DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED')),
    employment_type TEXT DEFAULT 'Full-time' CHECK (employment_type IN ('Full-time', 'Part-time', 'Contract')),
    location TEXT,
    work_arrangement TEXT DEFAULT 'Onsite' CHECK (work_arrangement IN ('Remote', 'Onsite', 'Hybrid')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES users(id),
    closed_date TIMESTAMP WITH TIME ZONE,
    applicant_count INTEGER DEFAULT 0
);

-- Applications Table
CREATE TABLE applications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    applicant_id UUID NOT NULL REFERENCES users(id),
    applicant_name TEXT NOT NULL,
    applicant_email TEXT NOT NULL,
    position_id UUID NOT NULL REFERENCES positions(id),
    position_title TEXT NOT NULL,
    department TEXT NOT NULL,
    queue_number INTEGER,
    queue_type TEXT CHECK (queue_type IN ('INITIAL', 'FINAL')),
    current_status TEXT DEFAULT 'APPLIED' CHECK (current_status IN ('APPLIED', 'QUEUE_ASSIGNED', 'INTERVIEW_IN_PROGRESS', 'INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'FAILED', 'CONDITIONAL', 'WAITLISTED', 'WITHDRAWN', 'NOT_ELIGIBLE_FOR_REHIRE', 'HIRED', 'REJECTED', 'PROMOTION', 'LATERAL_TRANSFER')),
    resume_url TEXT,
    resume_name TEXT,
    assigned_recruiter_id UUID REFERENCES users(id),
    assigned_recruiter_name TEXT,
    assigned_interview_room_id UUID,
    assigned_interview_room_name TEXT,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    approved_at TIMESTAMP WITH TIME ZONE,
    interview_completed_at TIMESTAMP WITH TIME ZONE,
    hired_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assessment_score INTEGER,
    interview_notes TEXT,
    final_interview_notes TEXT,
    interview_room TEXT,
    interviewer_name TEXT,
    interview_grading JSONB,
    pis JSONB -- Personal Info Sheet as JSON
);

-- Status History Table
CREATE TABLE status_history (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    from_status TEXT CHECK (from_status IN ('APPLIED', 'QUEUE_ASSIGNED', 'INTERVIEW_IN_PROGRESS', 'INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'FAILED', 'CONDITIONAL', 'WAITLISTED', 'WITHDRAWN', 'NOT_ELIGIBLE_FOR_REHIRE', 'HIRED', 'REJECTED', 'PROMOTION', 'LATERAL_TRANSFER')),
    to_status TEXT NOT NULL CHECK (to_status IN ('APPLIED', 'QUEUE_ASSIGNED', 'INTERVIEW_IN_PROGRESS', 'INITIAL_INTERVIEW', 'ASSESSMENT', 'FINAL_INTERVIEW', 'PASSED', 'FAILED', 'CONDITIONAL', 'WAITLISTED', 'WITHDRAWN', 'NOT_ELIGIBLE_FOR_REHIRE', 'HIRED', 'REJECTED', 'PROMOTION', 'LATERAL_TRANSFER')),
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    changed_by UUID REFERENCES users(id),
    notes TEXT
);

-- Queue Table
CREATE TABLE queue (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications(id),
    queue_date DATE NOT NULL,
    queue_number INTEGER NOT NULL,
    queue_type TEXT NOT NULL CHECK (queue_type IN ('INITIAL', 'FINAL')),
    status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'calling', 'interviewing', 'completed', 'skipped')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(queue_date, queue_type, queue_number)
);

-- Notifications Table
CREATE TABLE notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    read_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB
);

-- Interview Rooms Table
CREATE TABLE interview_rooms (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT,
    capacity INTEGER DEFAULT 1,
    equipment JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit Logs Table
CREATE TABLE audit_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    action TEXT NOT NULL,
    resource_type TEXT,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Interview Questions Table
CREATE TABLE interview_questions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    question TEXT NOT NULL,
    category TEXT,
    difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
    type TEXT DEFAULT 'general' CHECK (type IN ('general', 'technical', 'behavioral', 'situational')),
    position_id UUID REFERENCES positions(id),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true
);

-- System Settings Table
CREATE TABLE system_settings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type TEXT DEFAULT 'string' CHECK (setting_type IN ('string', 'number', 'boolean', 'json')),
    description TEXT,
    updated_by UUID REFERENCES users(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_applications_applicant_id ON applications(applicant_id);
CREATE INDEX idx_applications_position_id ON applications(position_id);
CREATE INDEX idx_applications_status ON applications(current_status);
CREATE INDEX idx_applications_applied_at ON applications(applied_at);
CREATE INDEX idx_status_history_application_id ON status_history(application_id);
CREATE INDEX idx_status_history_changed_at ON status_history(changed_at);
CREATE INDEX idx_queue_date ON queue(queue_date);
CREATE INDEX idx_queue_type ON queue(queue_type);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_queue_updated_at BEFORE UPDATE ON queue FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_interview_rooms_updated_at BEFORE UPDATE ON interview_rooms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default system settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
('max_queue_per_day', '50', 'number', 'Maximum number of queue slots available per day'),
('auto_assign_recruiter', 'true', 'boolean', 'Automatically assign a recruiter to new applications'),
('interview_duration_minutes', '30', 'number', 'Default duration for each interview session in minutes'),
('allow_walk_in_applicants', 'false', 'boolean', 'Allow walk-in applicants to register directly at the venue'),
('require_assessment_before_final', 'true', 'boolean', 'Require candidates to pass assessment before final interview'),
('notification_email_enabled', 'true', 'boolean', 'Send email notifications for status changes'),
('data_retention_days', '365', 'number', 'Number of days to retain applicant data before archival'),
('company_name', 'Recruitment360', 'string', 'Organization name displayed across the system');

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Row Level Security Policies

-- Users can only see and update their own profile
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Recruiters and admins can view all users" ON users FOR SELECT USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);
CREATE POLICY "Admins can manage all users" ON users FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
);

-- Positions policies
CREATE POLICY "All authenticated users can view open positions" ON positions FOR SELECT USING (
    status = 'OPEN' AND auth.role() IS NOT NULL
);
CREATE POLICY "Recruiters and admins can view all positions" ON positions FOR SELECT USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);
CREATE POLICY "Recruiters and admins can manage positions" ON positions FOR ALL USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);

-- Applications policies
CREATE POLICY "Applicants can view own applications" ON applications FOR SELECT USING (
    auth.uid() = applicant_id
);
CREATE POLICY "Recruiters and admins can view all applications" ON applications FOR SELECT USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);
CREATE POLICY "Recruiters and admins can manage applications" ON applications FOR ALL USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);

-- Status history policies
CREATE POLICY "Users can view own status history" ON status_history FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM applications 
        WHERE applications.id = status_history.application_id 
        AND applications.applicant_id = auth.uid()
    )
);
CREATE POLICY "Recruiters and admins can view all status history" ON status_history FOR SELECT USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);
CREATE POLICY "Recruiters and admins can manage status history" ON status_history FOR ALL USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all notifications" ON notifications FOR SELECT USING (
    auth.jwt() ->> 'role' = 'admin'
);
CREATE POLICY "Admins can manage all notifications" ON notifications FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
);

-- Queue policies
CREATE POLICY "Authenticated users can view queue" ON queue FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Recruiters and admins can manage queue" ON queue FOR ALL USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);

-- Interview rooms policies
CREATE POLICY "Authenticated users can view rooms" ON interview_rooms FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Recruiters and admins can manage rooms" ON interview_rooms FOR ALL USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);

-- Interview questions policies
CREATE POLICY "Authenticated users can view questions" ON interview_questions FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Recruiters and admins can manage questions" ON interview_questions FOR ALL USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);

-- Audit logs policies
CREATE POLICY "Users can create audit logs" ON audit_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Recruiters and admins can view audit logs" ON audit_logs FOR SELECT USING (
    auth.jwt() ->> 'role' IN ('recruiter', 'admin')
);

-- System settings policies
CREATE POLICY "Authenticated users can view settings" ON system_settings FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Admins can manage settings" ON system_settings FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
);

-- Create function to get user role for RLS
CREATE OR REPLACE FUNCTION auth.role() 
RETURNS TEXT 
LANGUAGE sql STABLE 
SECURITY DEFINER
AS $$
  -- Handle authentication context safely
  BEGIN
    RETURN COALESCE(
      auth.jwt() ->> 'role', 
      current_setting('request.jwt.claims', true)::json ->> 'role',
      'anonymous'
    );
  EXCEPTION
    WHEN OTHERS THEN
      -- Return anonymous if JWT parsing fails
      RETURN 'anonymous';
  END;
$$;
