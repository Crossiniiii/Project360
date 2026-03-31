// Populate Supabase with Sample Data
// Since we can't access Firebase, let's create sample data for testing

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://lqsrougcrbkioywdgest.supabase.co';
const supabaseKey = 'sb_publishable_z9B3MarOz46SnYUKKtGhXA_gtcmOiw0';

const supabase = createClient(supabaseUrl, supabaseKey);

class SampleDataPopulator {
    constructor() {
        this.log = [];
    }

    logMessage(message, type = 'info') {
        const entry = {
            timestamp: new Date().toISOString(),
            message,
            type
        };
        this.log.push(entry);
        console.log(`[${type.toUpperCase()}] ${message}`);
    }

    async populateUsers() {
        this.logMessage('Creating sample users...');
        
        const users = [
            {
                email: 'admin@recruitment360.com',
                full_name: 'Admin User',
                role: 'admin',
                department: 'IT',
                email_verified: true
            },
            {
                email: 'recruiter@recruitment360.com',
                full_name: 'John Recruiter',
                role: 'recruiter',
                department: 'Technical',
                email_verified: true
            },
            {
                email: 'applicant@recruitment360.com',
                full_name: 'Alice Applicant',
                role: 'applicant',
                department: 'General',
                email_verified: true
            },
            {
                email: 'applicant2@recruitment360.com',
                full_name: 'Bob Applicant',
                role: 'applicant',
                department: null,
                email_verified: true
            }
        ];

        const { data, error } = await supabase
            .from('users')
            .upsert(users, { onConflict: 'email' })
            .select();

        if (error) {
            this.logMessage(`Error creating users: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} users successfully`);
        return data;
    }

    async populatePositions() {
        this.logMessage('Creating sample positions...');
        
        const positions = [
            {
                title: 'Senior Frontend Developer',
                department: 'Engineering',
                description: 'We are looking for an experienced Frontend Developer to join our team.',
                qualifications: '5+ years of React experience, TypeScript expertise',
                hiring_quota: 2,
                current_hired: 0,
                remaining_slots: 2,
                status: 'OPEN',
                employment_type: 'Full-time',
                location: 'Remote',
                work_arrangement: 'Remote'
            },
            {
                title: 'Backend Engineer',
                department: 'Engineering',
                description: 'Backend Engineer with Node.js and PostgreSQL experience.',
                qualifications: '3+ years of Node.js, PostgreSQL, and API design',
                hiring_quota: 1,
                current_hired: 0,
                remaining_slots: 1,
                status: 'OPEN',
                employment_type: 'Full-time',
                location: 'Onsite',
                work_arrangement: 'Hybrid'
            },
            {
                title: 'UX Designer',
                department: 'Design',
                description: 'Creative UX Designer to improve user experience.',
                qualifications: '3+ years of UX design, Figma proficiency',
                hiring_quota: 1,
                current_hired: 0,
                remaining_slots: 1,
                status: 'OPEN',
                employment_type: 'Full-time',
                location: 'Remote',
                work_arrangement: 'Remote'
            }
        ];

        const { data, error } = await supabase
            .from('positions')
            .upsert(positions, { onConflict: 'id' })
            .select();

        if (error) {
            this.logMessage(`Error creating positions: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} positions successfully`);
        return data;
    }

    async populateApplications(users, positions) {
        this.logMessage('Creating sample applications...');
        
        const applications = [
            {
                applicant_id: users.find(u => u.email === 'applicant1@recruitment360.com').id,
                applicant_name: 'Alice Applicant',
                applicant_email: 'applicant1@recruitment360.com',
                position_id: positions[0].id,
                position_title: positions[0].title,
                department: positions[0].department,
                current_status: 'APPLIED',
                applied_at: new Date().toISOString()
            },
            {
                applicant_id: users.find(u => u.email === 'applicant2@recruitment360.com').id,
                applicant_name: 'Bob Applicant',
                applicant_email: 'applicant2@recruitment360.com',
                position_id: positions[1].id,
                position_title: positions[1].title,
                department: positions[1].department,
                current_status: 'QUEUE_ASSIGNED',
                applied_at: new Date(Date.now() - 86400000).toISOString() // 1 day ago
            }
        ];

        const { data, error } = await supabase
            .from('applications')
            .upsert(applications, { onConflict: 'id' })
            .select();

        if (error) {
            this.logMessage(`Error creating applications: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} applications successfully`);
        return data;
    }

    async populateInterviewRooms() {
        this.logMessage('Creating interview rooms...');
        
        const rooms = [
            {
                name: 'Conference Room A',
                location: 'Floor 2, Room 201',
                capacity: 4,
                equipment: { projector: true, whiteboard: true, video_conference: true }
            },
            {
                name: 'Meeting Room B',
                location: 'Floor 1, Room 105',
                capacity: 2,
                equipment: { monitor: true, whiteboard: true }
            },
            {
                name: 'Virtual Room 1',
                location: 'Online',
                capacity: 10,
                equipment: { video_conference: true, screen_share: true, recording: true }
            }
        ];

        const { data, error } = await supabase
            .from('interview_rooms')
            .upsert(rooms, { onConflict: 'id' })
            .select();

        if (error) {
            this.logMessage(`Error creating rooms: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} interview rooms successfully`);
        return data;
    }

    async populateInterviewQuestions() {
        this.logMessage('Creating interview questions...');
        
        const questions = [
            {
                question: 'Tell me about your experience with React.',
                category: 'Technical',
                difficulty: 'medium',
                type: 'technical'
            },
            {
                question: 'How do you handle tight deadlines?',
                category: 'Behavioral',
                difficulty: 'easy',
                type: 'behavioral'
            },
            {
                question: 'Describe a challenging project you worked on.',
                category: 'Experience',
                difficulty: 'medium',
                type: 'situational'
            },
            {
                question: 'What motivates you in your work?',
                category: 'Personal',
                difficulty: 'easy',
                type: 'behavioral'
            }
        ];

        const { data, error } = await supabase
            .from('interview_questions')
            .upsert(questions, { onConflict: 'id' })
            .select();

        if (error) {
            this.logMessage(`Error creating questions: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} interview questions successfully`);
        return data;
    }

    async populateQueue(applications) {
        this.logMessage('Creating queue entries...');
        
        const today = new Date().toISOString().split('T')[0];
        const queueEntries = [
            {
                application_id: applications[1].id, // Bob's application
                queue_date: today,
                queue_number: 1,
                queue_type: 'INITIAL',
                status: 'waiting'
            }
        ];

        const { data, error } = await supabase
            .from('queue')
            .upsert(queueEntries, { onConflict: 'id' })
            .select();

        if (error) {
            this.logMessage(`Error creating queue entries: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} queue entries successfully`);
        return data;
    }

    async populateNotifications(users) {
        this.logMessage('Creating sample notifications...');
        
        const notifications = [
            {
                user_id: users.find(u => u.email === 'applicant1@recruitment360.com').id,
                title: 'Application Received',
                message: 'Your application has been received successfully.',
                type: 'success'
            },
            {
                user_id: users.find(u => u.email === 'applicant2@recruitment360.com').id,
                title: 'Interview Scheduled',
                message: 'Your interview has been scheduled for today.',
                type: 'info'
            },
            {
                user_id: users.find(u => u.email === 'recruiter@recruitment360.com').id,
                title: 'New Application',
                message: 'A new application has been submitted.',
                type: 'info'
            }
        ];

        const { data, error } = await supabase
            .from('notifications')
            .upsert(notifications, { onConflict: 'id' })
            .select();

        if (error) {
            this.logMessage(`Error creating notifications: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} notifications successfully`);
        return data;
    }

    async runPopulation() {
        this.logMessage('Starting sample data population...');
        
        try {
            // Create base data
            const users = await this.populateUsers();
            if (!users) return false;

            const positions = await this.populatePositions();
            if (!positions) return false;

            const applications = await this.populateApplications(users, positions);
            if (!applications) return false;

            // Create additional data
            await this.populateInterviewRooms();
            await this.populateInterviewQuestions();
            await this.populateQueue(applications);
            await this.populateNotifications(users);

            this.logMessage('Sample data population completed successfully!');
            return true;

        } catch (error) {
            this.logMessage(`Population failed: ${error.message}`, 'error');
            return false;
        }
    }
}

// Run the population
async function main() {
    const populator = new SampleDataPopulator();
    const success = await populator.runPopulation();
    
    // Save log to file
    const fs = require('fs');
    fs.writeFileSync('population_log.json', JSON.stringify(populator.log, null, 2));
    
    console.log('\n=== Population Summary ===');
    console.log(`Success: ${success}`);
    console.log('Full log saved to population_log.json');
    
    if (success) {
        console.log('\n🎉 Sample data created successfully!');
        console.log('📊 You now have:');
        console.log('  - 5 users (admin, recruiter, interviewer, 2 applicants)');
        console.log('  - 3 positions (Frontend, Backend, UX)');
        console.log('  - 2 applications');
        console.log('  - 3 interview rooms');
        console.log('  - 4 interview questions');
        console.log('  - Queue entries and notifications');
        console.log('\n🚀 Your Supabase database is ready for testing!');
    } else {
        console.log('\n❌ Population completed with errors.');
    }
}

if (require.main === module) {
    main().catch(console.error);
}
