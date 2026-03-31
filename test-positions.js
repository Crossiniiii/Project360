// Quick test script to check positions table access
import { supabase } from './src/shared/services/supabase.js';

async function testPositionsAccess() {
  console.log('Testing positions table access...');
  
  try {
    // Test 1: Try to get all positions
    const { data: allPositions, error: allError } = await supabase
      .from('positions')
      .select('*');
    
    console.log('All positions result:', { allPositions, allError });
    
    // Test 2: Try to get only open positions  
    const { data: openPositions, error: openError } = await supabase
      .from('positions')
      .select('*')
      .eq('status', 'OPEN');
    
    console.log('Open positions result:', { openPositions, openError });
    
    // Test 3: Check RLS status
    const { data: rlsStatus } = await supabase
      .from('pg_stat_user_tables')
      .select('rowsecurity')
      .eq('schemaname', 'public')
      .eq('tablename', 'positions');
    
    console.log('RLS enabled on positions:', rlsStatus);
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testPositionsAccess();
