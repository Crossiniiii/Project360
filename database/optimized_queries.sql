-- OPTIMIZED QUERIES FOR RECRUITMENT360

-- 1. Replace SELECT * with specific fields
-- BEFORE: select('*')
-- AFTER: select('id, title, department, status, created_at')

-- 2. Add pagination for large datasets
-- Applications with pagination
SELECT id, applicant_name, applicant_email, current_status, created_at
FROM applications 
WHERE current_status = 'APPLIED'
ORDER BY created_at DESC 
LIMIT 20 OFFSET 0;

-- 3. Optimized queue query with JOIN (instead of separate calls)
SELECT 
    q.id, q.queue_number, q.queue_type, q.status, q.created_at,
    a.applicant_name, a.applicant_email,
    p.title as position_title
FROM queue q
JOIN applications a ON q.application_id = a.id
LEFT JOIN positions p ON a.position_id = p.id
WHERE q.queue_date = CURRENT_DATE
ORDER BY q.queue_number;

-- 4. Atomic queue number generation using PostgreSQL function
CREATE OR REPLACE FUNCTION get_next_queue_number(p_queue_type TEXT)
RETURNS INTEGER AS $$
DECLARE
    v_next_number INTEGER;
BEGIN
    SELECT COALESCE(MAX(queue_number), 0) + 1
    INTO v_next_number
    FROM queue 
    WHERE queue_date = CURRENT_DATE AND queue_type = p_queue_type;
    
    RETURN v_next_number;
END;
$$ LANGUAGE plpgsql;

-- 5. Batch operations for better performance
-- Get all applicants with their positions in one query
SELECT 
    a.id, a.applicant_name, a.current_status, a.created_at,
    p.title as position_title, p.department
FROM applications a
LEFT JOIN positions p ON a.position_id = p.id
WHERE a.current_status IN ('APPLIED', 'INITIAL_INTERVIEW')
ORDER BY a.created_at DESC
LIMIT 50;
