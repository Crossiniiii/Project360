-- RECOMMENDED INDEXES FOR PERFORMANCE OPTIMIZATION

-- 1. Users table indexes
CREATE INDEX CONCURRENTLY idx_users_email ON users(email);
CREATE INDEX CONCURRENTLY idx_users_role ON users(role);
CREATE INDEX CONCURRENTLY idx_users_active ON users(is_active) WHERE is_active = true;
CREATE INDEX CONCURRENTLY idx_users_created_at ON users(created_at);

-- 2. Applications table indexes (critical)
CREATE INDEX CONCURRENTLY idx_applications_status ON applications(current_status);
CREATE INDEX CONCURRENTLY idx_applications_applicant ON applications(applicant_id);
CREATE INDEX CONCURRENTLY idx_applications_position ON applications(position_id);
CREATE INDEX CONCURRENTLY idx_applications_created_at ON applications(created_at DESC);
CREATE INDEX CONCURRENTLY idx_applications_composite ON applications(current_status, created_at DESC);

-- 3. Queue table indexes (critical for performance)
CREATE UNIQUE INDEX CONCURRENTLY idx_queue_unique ON queue(queue_date, queue_type, queue_number);
CREATE INDEX CONCURRENTLY idx_queue_date_type ON queue(queue_date, queue_type);
CREATE INDEX CONCURRENTLY idx_queue_status ON queue(status);
CREATE INDEX CONCURRENTLY idx_queue_application ON queue(application_id);

-- 4. Positions table indexes
CREATE INDEX CONCURRENTLY idx_positions_status ON positions(status);
CREATE INDEX CONCURRENTLY idx_positions_department ON positions(department);
CREATE INDEX CONCURRENTLY idx_positions_created_at ON positions(created_at DESC);

-- 5. Notifications table indexes
CREATE INDEX CONCURRENTLY idx_notifications_user ON notifications(user_id);
CREATE INDEX CONCURRENTLY idx_notifications_read ON notifications(is_read);
CREATE INDEX CONCURRENTLY idx_notifications_created ON notifications(created_at DESC);

-- 6. Audit logs indexes
CREATE INDEX CONCURRENTLY idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX CONCURRENTLY idx_audit_user ON audit_logs(user_id);
CREATE INDEX CONCURRENTLY idx_audit_action ON audit_logs(action);

-- 7. Status history indexes
CREATE INDEX CONCURRENTLY idx_status_application ON status_history(application_id);
CREATE INDEX CONCURRENTLY idx_status_created ON status_history(created_at DESC);
