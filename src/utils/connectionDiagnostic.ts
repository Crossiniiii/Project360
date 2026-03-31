// Connection Diagnostic Tool
// Use this to debug Supabase connection issues

export class ConnectionDiagnostic {
    static async runDiagnostic() {
        console.log('🔍 Starting Supabase Connection Diagnostic...\n');
        
        const results = {
            envVars: this.checkEnvironmentVariables(),
            networkTest: await this.testNetworkConnection(),
            authTest: await this.testAuthConnection(),
            dbTest: await this.testDatabaseConnection(),
            summary: ''
        };
        
        results.summary = this.generateSummary(results);
        
        console.log('📊 Diagnostic Results:', results);
        return results;
    }
    
    static checkEnvironmentVariables() {
        const results = {
            url: !!import.meta.env.VITE_SUPABASE_URL,
            key: !!import.meta.env.VITE_SUPABASE_ANON_KEY,
            urlValue: import.meta.env.VITE_SUPABASE_URL?.substring(0, 20) + '...',
            keyValue: import.meta.env.VITE_SUPABASE_ANON_KEY?.substring(0, 20) + '...'
        };
        
        console.log('🔧 Environment Variables:');
        console.log(`  VITE_SUPABASE_URL: ${results.url ? '✅ Set' : '❌ Missing'} ${results.urlValue}`);
        console.log(`  VITE_SUPABASE_ANON_KEY: ${results.key ? '✅ Set' : '❌ Missing'} ${results.keyValue}`);
        
        return results;
    }
    
    static async testNetworkConnection() {
        const url = import.meta.env.VITE_SUPABASE_URL;
        if (!url) {
            console.log('🌐 Network Test: ❌ No URL configured');
            return { success: false, error: 'No URL configured' };
        }
        
        try {
            console.log('🌐 Testing network connection...');
            const startTime = Date.now();
            
            const response = await fetch(`${url}/rest/v1/`, {
                method: 'GET',
                headers: {
                    'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY || '',
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`
                }
            });
            
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            console.log(`🌐 Network Test: ${response.ok ? '✅ Success' : '❌ Failed'} (${responseTime}ms)`);
            console.log(`  Status: ${response.status} ${response.statusText}`);
            
            return { 
                success: response.ok, 
                responseTime,
                status: response.status,
                statusText: response.statusText
            };
        } catch (error) {
            console.log('🌐 Network Test: ❌ Failed');
            console.log(`  Error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    
    static async testAuthConnection() {
        try {
            console.log('🔐 Testing auth connection...');
            const startTime = Date.now();
            
            // Import supabase dynamically to avoid issues
            const { supabase } = await import('@/shared/services/supabase');
            
            const result = await supabase.auth.getSession();
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            console.log(`🔐 Auth Test: ✅ Success (${responseTime}ms)`);
            console.log(`  Session: ${result.data.session ? 'Active' : 'None'}`);
            
            return { 
                success: true, 
                responseTime,
                hasSession: !!result.data.session
            };
        } catch (error) {
            console.log('🔐 Auth Test: ❌ Failed');
            console.log(`  Error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    
    static async testDatabaseConnection() {
        try {
            console.log('🗄️ Testing database connection...');
            const startTime = Date.now();
            
            const { supabase } = await import('@/shared/services/supabase');
            
            const result = await supabase
                .from('positions')
                .select('id')
                .limit(1);
                
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            console.log(`🗄️ Database Test: ${result.error ? '❌ Failed' : '✅ Success'} (${responseTime}ms)`);
            if (result.error) {
                console.log(`  Error: ${result.error.message}`);
            }
            
            return { 
                success: !result.error, 
                responseTime,
                error: result.error?.message,
                dataCount: result.data?.length || 0
            };
        } catch (error) {
            console.log('🗄️ Database Test: ❌ Failed');
            console.log(`  Error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    
    static generateSummary(results: any) {
        const issues = [];
        
        if (!results.envVars.url) issues.push('Missing VITE_SUPABASE_URL');
        if (!results.envVars.key) issues.push('Missing VITE_SUPABASE_ANON_KEY');
        if (!results.networkTest.success) issues.push('Network connection failed');
        if (!results.authTest.success) issues.push('Auth connection failed');
        if (!results.dbTest.success) issues.push('Database connection failed');
        
        if (issues.length === 0) {
            return '✅ All connections working properly';
        } else {
            return `❌ Issues found: ${issues.join(', ')}`;
        }
    }
}

// Auto-run diagnostic in development
if (import.meta.env.DEV) {
    // Uncomment to auto-run diagnostic on page load
    // setTimeout(() => ConnectionDiagnostic.runDiagnostic(), 1000);
}
