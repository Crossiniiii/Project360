// Populate Supabase with Sample Data using Service Role Key
// This bypasses RLS policies

const { createClient } = require('@supabase/supabase-js');

// Use service role key for admin permissions
const supabaseUrl = 'https://lqsrougcrbkioywdgest.supabase.co';
const supabaseServiceKey = 'YOUR_SERVICE_ROLE_KEY'; // Get this from Supabase dashboard

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

class AdminDataPopulator {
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
        this.logMessage('Creating sample users with admin permissions...');
        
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
                department: 'HR',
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
            .upsert(positions, { onConflict: 'title' })
            .select();

        if (error) {
            this.logMessage(`Error creating positions: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created ${data.length} positions successfully`);
        return data;
    }

    async createSimpleData() {
        this.logMessage('Creating minimal test data...');
        
        // Just create one user to test
        const { data, error } = await supabase
            .from('users')
            .insert([{
                email: 'test@recruitment360.com',
                full_name: 'Test User',
                role: 'admin',
                email_verified: true
            }])
            .select();

        if (error) {
            this.logMessage(`Error creating test user: ${error.message}`, 'error');
            return false;
        }

        this.logMessage(`Created test user: ${data[0].email}`);
        return data;
    }

    async runSimplePopulation() {
        this.logMessage('Starting simple data population...');
        
        try {
            const result = await this.createSimpleData();
            
            if (result) {
                this.logMessage('Simple data population completed successfully!');
                return true;
            }
            return false;

        } catch (error) {
            this.logMessage(`Population failed: ${error.message}`, 'error');
            return false;
        }
    }
}

// Run the population
async function main() {
    const populator = new AdminDataPopulator();
    const success = await populator.runSimplePopulation();
    
    console.log('\n=== Population Summary ===');
    console.log(`Success: ${success}`);
    
    if (success) {
        console.log('\n🎉 Test data created successfully!');
        console.log('🚀 Your Supabase database is ready for testing!');
        console.log('\n📋 Next steps:');
        console.log('1. Test connection: node test_supabase_connection.cjs');
        console.log('2. Update your app code to use Supabase');
        console.log('3. Test authentication and CRUD operations');
    } else {
        console.log('\n❌ Population failed.');
        console.log('🔧 Try disabling RLS first:');
        console.log('1. Open Supabase dashboard');
        console.log('2. Run: ALTER TABLE users DISABLE ROW LEVEL SECURITY;');
        console.log('3. Run this script again');
    }
}

if (require.main === module) {
    main().catch(console.error);
}
