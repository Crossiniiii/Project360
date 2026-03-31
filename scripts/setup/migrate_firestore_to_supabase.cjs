// Migration Script: Firestore to Supabase
// Run this script to migrate all data from Firestore to Supabase

const { createClient } = require('@supabase/supabase-js');
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, doc, getDoc } = require('firebase/firestore');

// Firebase configuration - Your actual project details
const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY || "your-api-key",
    authDomain: "projectc-4fea4.firebaseapp.com",
    projectId: "projectc-4fea4",
    storageBucket: "projectc-4fea4.appspot.com",
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
    appId: process.env.VITE_FIREBASE_APP_ID || "your-app-id"
};

// Supabase configuration
const supabaseUrl = 'https://lqsrougcrbkioywdgest.supabase.co';
const supabaseKey = 'sb_publishable_z9B3MarOz46SnYUKKtGhXA_gtcmOiw0';

// Initialize clients
const firebaseApp = initializeApp(firebaseConfig);
const firestore = getFirestore(firebaseApp);
const supabase = createClient(supabaseUrl, supabaseKey);

// Migration functions
class FirestoreToSupabaseMigrator {
    constructor() {
        this.migrationLog = [];
        this.errors = [];
    }

    log(message, type = 'info') {
        const logEntry = {
            timestamp: new Date().toISOString(),
            message,
            type
        };
        this.migrationLog.push(logEntry);
        console.log(`[${type.toUpperCase()}] ${message}`);
    }

    async migrateUsers() {
        this.log('Starting users migration...');
        
        try {
            const usersSnapshot = await getDocs(collection(firestore, 'users'));
            const users = [];
            
            for (const doc of usersSnapshot.docs) {
                const userData = doc.data();
                const user = {
                    id: doc.id,
                    email: userData.email || '',
                    full_name: userData.full_name || userData.displayName || '',
                    phone: userData.phone || null,
                    role: userData.role || 'applicant',
                    department: userData.department || null,
                    is_active: userData.is_active !== false,
                    created_at: userData.created_at || new Date().toISOString(),
                    updated_at: userData.updated_at || new Date().toISOString(),
                    last_login: userData.last_login || null,
                    failed_login_attempts: userData.failed_login_attempts || 0,
                    account_locked_until: userData.account_locked_until || null,
                    email_verified: userData.email_verified || false
                };
                users.push(user);
            }

            if (users.length > 0) {
                const { data, error } = await supabase
                    .from('users')
                    .upsert(users, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${users.length} users successfully`);
            } else {
                this.log('No users found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating users: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migratePositions() {
        this.log('Starting positions migration...');
        
        try {
            const positionsSnapshot = await getDocs(collection(firestore, 'positions'));
            const positions = [];
            
            for (const doc of positionsSnapshot.docs) {
                const positionData = doc.data();
                const position = {
                    id: doc.id,
                    title: positionData.title || '',
                    department: positionData.department || '',
                    description: positionData.description || '',
                    qualifications: positionData.qualifications || positionData.requirements || '',
                    hiring_quota: positionData.hiring_quota || 0,
                    current_hired: positionData.current_hired || 0,
                    remaining_slots: positionData.remaining_slots || 0,
                    status: positionData.status || 'OPEN',
                    employment_type: positionData.employment_type || positionData.type || 'Full-time',
                    location: positionData.location || '',
                    work_arrangement: positionData.work_arrangement || 'Onsite',
                    created_at: positionData.created_at || new Date().toISOString(),
                    created_by: positionData.created_by || null,
                    closed_date: positionData.closed_date || null,
                    applicant_count: positionData.applicant_count || 0
                };
                positions.push(position);
            }

            if (positions.length > 0) {
                const { data, error } = await supabase
                    .from('positions')
                    .upsert(positions, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${positions.length} positions successfully`);
            } else {
                this.log('No positions found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating positions: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migrateApplications() {
        this.log('Starting applications migration...');
        
        try {
            const applicationsSnapshot = await getDocs(collection(firestore, 'applications'));
            const applications = [];
            
            for (const doc of applicationsSnapshot.docs) {
                const appData = doc.data();
                
                // Get user info for applicant details
                let applicantName = '';
                let applicantEmail = '';
                try {
                    const userDoc = await getDoc(doc(firestore, 'users', appData.applicant_id));
                    if (userDoc.exists()) {
                        const userData = userDoc.data();
                        applicantName = userData.full_name || userData.displayName || '';
                        applicantEmail = userData.email || '';
                    }
                } catch (error) {
                    this.log(`Could not fetch user info for application ${doc.id}`, 'warning');
                }

                // Get position info
                let positionTitle = '';
                let department = '';
                try {
                    const positionDoc = await getDoc(doc(firestore, 'positions', appData.position_id));
                    if (positionDoc.exists()) {
                        const positionData = positionDoc.data();
                        positionTitle = positionData.title || '';
                        department = positionData.department || '';
                    }
                } catch (error) {
                    this.log(`Could not fetch position info for application ${doc.id}`, 'warning');
                }

                const application = {
                    id: doc.id,
                    applicant_id: appData.applicant_id || '',
                    applicant_name: applicantName,
                    applicant_email: applicantEmail,
                    position_id: appData.position_id || '',
                    position_title: positionTitle,
                    department: department,
                    queue_number: appData.queue_number || null,
                    queue_type: appData.queue_type || null,
                    current_status: this.mapStatus(appData.status || 'APPLIED'),
                    resume_url: appData.resume_url || null,
                    resume_name: appData.resume_name || null,
                    assigned_recruiter_id: appData.assigned_recruiter_id || null,
                    assigned_recruiter_name: appData.assigned_recruiter_name || null,
                    assigned_interview_room_id: appData.assigned_interview_room_id || null,
                    assigned_interview_room_name: appData.assigned_interview_room_name || null,
                    applied_at: appData.applied_at || appData.created_at || new Date().toISOString(),
                    approved_at: appData.approved_at || null,
                    interview_completed_at: appData.interview_completed_at || null,
                    hired_at: appData.hired_at || null,
                    updated_at: appData.updated_at || new Date().toISOString(),
                    assessment_score: appData.assessment_score || null,
                    interview_notes: appData.interview_notes || null,
                    final_interview_notes: appData.final_interview_notes || null,
                    interview_room: appData.interview_room || null,
                    interviewer_name: appData.interviewer_name || null,
                    interview_grading: appData.interview_grading || null,
                    pis: appData.pis || appData.personal_info || null
                };
                applications.push(application);
            }

            if (applications.length > 0) {
                const { data, error } = await supabase
                    .from('applications')
                    .upsert(applications, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${applications.length} applications successfully`);
            } else {
                this.log('No applications found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating applications: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migrateStatusHistory() {
        this.log('Starting status history migration...');
        
        try {
            const historySnapshot = await getDocs(collection(firestore, 'statusHistory'));
            const historyEntries = [];
            
            for (const doc of historySnapshot.docs) {
                const historyData = doc.data();
                const entry = {
                    id: doc.id,
                    application_id: historyData.application_id || '',
                    from_status: this.mapStatus(historyData.from_status) || null,
                    to_status: this.mapStatus(historyData.to_status) || 'APPLIED',
                    changed_at: historyData.changed_at || new Date().toISOString(),
                    changed_by: historyData.changed_by || null,
                    notes: historyData.notes || null
                };
                historyEntries.push(entry);
            }

            if (historyEntries.length > 0) {
                const { data, error } = await supabase
                    .from('status_history')
                    .upsert(historyEntries, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${historyEntries.length} status history entries successfully`);
            } else {
                this.log('No status history found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating status history: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migrateQueue() {
        this.log('Starting queue migration...');
        
        try {
            const queueSnapshot = await getDocs(collection(firestore, 'queue'));
            const queueEntries = [];
            
            for (const doc of queueSnapshot.docs) {
                const queueData = doc.data();
                const entry = {
                    id: doc.id,
                    application_id: queueData.application_id || '',
                    queue_date: queueData.queue_date || new Date().toISOString().split('T')[0],
                    queue_number: queueData.queue_number || 1,
                    queue_type: queueData.queue_type || 'INITIAL',
                    status: queueData.status || 'waiting',
                    created_at: queueData.created_at || new Date().toISOString(),
                    updated_at: queueData.updated_at || new Date().toISOString()
                };
                queueEntries.push(entry);
            }

            if (queueEntries.length > 0) {
                const { data, error } = await supabase
                    .from('queue')
                    .upsert(queueEntries, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${queueEntries.length} queue entries successfully`);
            } else {
                this.log('No queue entries found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating queue: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migrateNotifications() {
        this.log('Starting notifications migration...');
        
        try {
            const notificationsSnapshot = await getDocs(collection(firestore, 'notifications'));
            const notifications = [];
            
            for (const doc of notificationsSnapshot.docs) {
                const notifData = doc.data();
                const notification = {
                    id: doc.id,
                    user_id: notifData.user_id || '',
                    title: notifData.title || 'Notification',
                    message: notifData.message || '',
                    type: notifData.type || 'info',
                    is_read: notifData.is_read || false,
                    created_at: notifData.created_at || new Date().toISOString(),
                    read_at: notifData.read_at || null,
                    metadata: notifData.metadata || null
                };
                notifications.push(notification);
            }

            if (notifications.length > 0) {
                const { data, error } = await supabase
                    .from('notifications')
                    .upsert(notifications, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${notifications.length} notifications successfully`);
            } else {
                this.log('No notifications found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating notifications: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migrateInterviewRooms() {
        this.log('Starting interview rooms migration...');
        
        try {
            const roomsSnapshot = await getDocs(collection(firestore, 'rooms'));
            const rooms = [];
            
            for (const doc of roomsSnapshot.docs) {
                const roomData = doc.data();
                const room = {
                    id: doc.id,
                    name: roomData.name || `Room ${doc.id}`,
                    location: roomData.location || '',
                    capacity: roomData.capacity || 1,
                    equipment: roomData.equipment || null,
                    is_active: roomData.is_active !== false,
                    created_at: roomData.created_at || new Date().toISOString(),
                    updated_at: roomData.updated_at || new Date().toISOString()
                };
                rooms.push(room);
            }

            if (rooms.length > 0) {
                const { data, error } = await supabase
                    .from('interview_rooms')
                    .upsert(rooms, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${rooms.length} interview rooms successfully`);
            } else {
                this.log('No interview rooms found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating interview rooms: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migrateInterviewQuestions() {
        this.log('Starting interview questions migration...');
        
        try {
            const questionsSnapshot = await getDocs(collection(firestore, 'questions'));
            const questions = [];
            
            for (const doc of questionsSnapshot.docs) {
                const questionData = doc.data();
                const question = {
                    id: doc.id,
                    question: questionData.question || '',
                    category: questionData.category || 'general',
                    difficulty: questionData.difficulty || 'medium',
                    type: questionData.type || 'general',
                    position_id: questionData.position_id || null,
                    created_by: questionData.created_by || null,
                    created_at: questionData.created_at || new Date().toISOString(),
                    is_active: questionData.is_active !== false
                };
                questions.push(question);
            }

            if (questions.length > 0) {
                const { data, error } = await supabase
                    .from('interview_questions')
                    .upsert(questions, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${questions.length} interview questions successfully`);
            } else {
                this.log('No interview questions found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating interview questions: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    async migrateAuditLogs() {
        this.log('Starting audit logs migration...');
        
        try {
            const auditSnapshot = await getDocs(collection(firestore, 'auditLogs'));
            const auditLogs = [];
            
            for (const doc of auditSnapshot.docs) {
                const auditData = doc.data();
                const log = {
                    id: doc.id,
                    user_id: auditData.user_id || null,
                    action: auditData.action || '',
                    resource_type: auditData.resource_type || null,
                    resource_id: auditData.resource_id || null,
                    old_values: auditData.old_values || null,
                    new_values: auditData.new_values || null,
                    ip_address: auditData.ip_address || null,
                    user_agent: auditData.user_agent || null,
                    created_at: auditData.created_at || new Date().toISOString()
                };
                auditLogs.push(log);
            }

            if (auditLogs.length > 0) {
                const { data, error } = await supabase
                    .from('audit_logs')
                    .upsert(auditLogs, { onConflict: 'id' })
                    .select();

                if (error) {
                    throw error;
                }
                
                this.log(`Migrated ${auditLogs.length} audit logs successfully`);
            } else {
                this.log('No audit logs found to migrate');
            }
            
        } catch (error) {
            this.log(`Error migrating audit logs: ${error.message}`, 'error');
            this.errors.push(error);
        }
    }

    mapStatus(firestoreStatus) {
        const statusMap = {
            'pending': 'APPLIED',
            'screening': 'INITIAL_INTERVIEW',
            'interview': 'INTERVIEW_IN_PROGRESS',
            'final': 'FINAL_INTERVIEW',
            'passed': 'PASSED',
            'failed': 'FAILED',
            'hired': 'HIRED',
            'rejected': 'REJECTED',
            'withdrawn': 'WITHDRAWN'
        };
        
        return statusMap[firestoreStatus] || firestoreStatus || 'APPLIED';
    }

    async runFullMigration() {
        this.log('Starting full migration from Firestore to Supabase...');
        
        const startTime = Date.now();
        
        try {
            // Run migrations in order of dependencies
            await this.migrateUsers();
            await this.migratePositions();
            await this.migrateApplications();
            await this.migrateStatusHistory();
            await this.migrateQueue();
            await this.migrateNotifications();
            await this.migrateInterviewRooms();
            await this.migrateInterviewQuestions();
            await this.migrateAuditLogs();
            
            const endTime = Date.now();
            const duration = ((endTime - startTime) / 1000).toFixed(2);
            
            this.log(`Migration completed in ${duration} seconds`);
            
            if (this.errors.length > 0) {
                this.log(`Migration completed with ${this.errors.length} errors`, 'warning');
                this.errors.forEach(error => {
                    this.log(`Error: ${error.message}`, 'error');
                });
            } else {
                this.log('Migration completed successfully without errors!');
            }
            
            return {
                success: this.errors.length === 0,
                duration: duration,
                errors: this.errors,
                log: this.migrationLog
            };
            
        } catch (error) {
            this.log(`Migration failed: ${error.message}`, 'error');
            return {
                success: false,
                error: error.message,
                errors: this.errors,
                log: this.migrationLog
            };
        }
    }
}

// Run the migration
async function main() {
    const migrator = new FirestoreToSupabaseMigrator();
    const result = await migrator.runFullMigration();
    
    // Save migration log to file
    const fs = require('fs');
    fs.writeFileSync('migration_log.json', JSON.stringify(result, null, 2));
    
    console.log('\n=== Migration Summary ===');
    console.log(`Success: ${result.success}`);
    console.log(`Duration: ${result.duration} seconds`);
    console.log(`Errors: ${result.errors.length}`);
    console.log('Full log saved to migration_log.json');
    
    if (result.success) {
        console.log('\n🎉 Migration completed successfully!');
        console.log('You can now update your application code to use Supabase.');
    } else {
        console.log('\n❌ Migration completed with errors.');
        console.log('Please check the migration log for details.');
    }
}

// Run if called directly
if (require.main === module) {
    main().catch(console.error);
}

module.exports = FirestoreToSupabaseMigrator;
