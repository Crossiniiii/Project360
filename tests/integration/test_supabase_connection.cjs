// Quick test to verify Supabase connection
// Run this after setting up your project

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://lqsrougcrbkioywdgest.supabase.co';
const supabaseKey = 'sb_publishable_z9B3MarOz46SnYUKKtGhXA_gtcmOiw0';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
    try {
        console.log('🔍 Testing Supabase connection...');
        
        // Test basic connection
        const { data, error } = await supabase
            .from('system_settings')
            .select('setting_key, setting_value')
            .limit(1);
        
        if (error) {
            console.error('❌ Connection failed:', error.message);
            console.log('\n🔧 This usually means:');
            console.log('1. Database tables don\'t exist yet');
            console.log('2. You need to run the SQL schema first');
            console.log('3. Check your Supabase project dashboard');
            return false;
        }
        
        console.log('✅ Connection successful!');
        console.log('📊 Sample data:', data);
        
        // Test users table
        const { data: users, error: usersError } = await supabase
            .from('users')
            .select('count')
            .single();
        
        if (usersError) {
            console.log('⚠️ Users table might not exist yet:', usersError.message);
        } else {
            console.log(`👥 Users in database: ${users.count}`);
        }
        
        return true;
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        return false;
    }
}

testConnection().then(success => {
    if (success) {
        console.log('\n🎉 Supabase is ready for migration!');
        console.log('📋 Next: Run the migration script to move your data');
        console.log('📖 Follow the MIGRATION_GUIDE.md for help');
    } else {
        console.log('\n🔧 Please check your setup and try again');
        console.log('📖 Follow the MIGRATION_GUIDE.md for help');
        console.log('\n📋 Quick fix:');
        console.log('1. Open: https://lqsrougcrbkioywdgest.supabase.co');
        console.log('2. Go to SQL Editor');
        console.log('3. Run the supabase_migration.sql file');
        console.log('4. Test connection again');
    }
});
