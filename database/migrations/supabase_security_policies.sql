-- Recruitment360 Security Policies
-- Run this AFTER tables are created

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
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
AS $$
  SELECT COALESCE(auth.jwt() ->> 'role', 'anonymous')
$$;
