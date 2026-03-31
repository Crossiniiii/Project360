// Quick test to verify Supabase connection
// Run this after setting up your project

const { createClient } = require('@supabase/supabase-js');

// Use environment variables if provided; otherwise fall back to hard-coded defaults (not recommended for CI).
const supabaseUrl = process.env.SUPABASE_URL || 'https://lqsrougcrbkioywdgest.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'sb_publishable_z9B3MarOz46SnYUKKtGhXA_gtcmOiw0';

// If essential credentials are not provided via environment, skip gracefully to avoid CI breakage.
if (!process.env.SUPABASE_URL && !process.env.SUPABASE_ANON_KEY) {
  console.log('⏭️ Supabase test skipped: SUPABASE_URL and SUPABASE_ANON_KEY not set in environment.');
  process.exit(0);
}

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
    } else {
        console.log('\n🔧 Please check your setup and try again');
        console.log('📖 Follow the MIGRATION_GUIDE.md for help');
    }
});
