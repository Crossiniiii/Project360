// Supabase Client Service
// Replacement for Firebase services in Recruitment360

import { createClient } from '@supabase/supabase-js';

// Supabase configuration with validation
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate environment variables
if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
}

// Connection health check
let connectionHealth = true;
let lastHealthCheck = 0;
const HEALTH_CHECK_INTERVAL = 30000; // 30 seconds

// Enhanced error handling with retry logic
export function handleSupabaseError(error: any, operation: string = 'database operation') {
    connectionHealth = false;
    console.error(`Supabase Error [${operation}]:`, {
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint
    });
    
    // Categorize errors for better handling
    if (error?.code === 'PGRST301' || error?.code === 'PGRST116') {
        throw new Error('Connection to database lost. Please check your internet connection.');
    } else if (error?.code?.startsWith('235')) {
        throw new Error('Database constraint violation. Please check your data.');
    } else if (error?.code?.startsWith('28')) {
        throw new Error('Permission denied. Please check your access rights.');
    } else {
        throw new Error(error?.message || `An error occurred during ${operation}`);
    }
}

// Retry wrapper for failed operations
async function withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000,
    operationName: string = 'operation'
): Promise<T> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            // Check connection health before operation
            if (!connectionHealth && Date.now() - lastHealthCheck > HEALTH_CHECK_INTERVAL) {
                await checkConnectionHealth();
            }
            
            const result = await operation();
            connectionHealth = true; // Mark as healthy on success
            return result;
        } catch (error: any) {
            lastError = error;
            console.warn(`Attempt ${attempt}/${maxRetries} failed for ${operationName}:`, error?.message);
            
            // Don't retry on certain error types
            if (error?.code?.startsWith('23') || error?.code?.startsWith('28')) {
                throw error;
            }
            
            if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, delay * attempt));
            }
        }
    }
    
    handleSupabaseError(lastError, operationName);
    throw lastError; // This line should never be reached due to handleSupabaseError
}

// Connection health check
async function checkConnectionHealth(): Promise<boolean> {
    try {
        const { error } = await supabase.from('positions').select('id').limit(1);
        connectionHealth = !error;
        lastHealthCheck = Date.now();
        return connectionHealth;
    } catch (error) {
        connectionHealth = false;
        lastHealthCheck = Date.now();
        return false;
    }
}

// Create Supabase client with enhanced configuration
export const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce' // More secure auth flow
    },
    db: {
        schema: 'public'
    },
    global: {
        headers: {
            'X-Client-Info': 'recruitment360-web'
        }
    }
});

// Auth helper functions with enhanced error handling
export const auth = {
    // Sign up with email and password
    async signUp(email: string, password: string, metadata?: any) {
        return withRetry(async () => {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: metadata,
                    emailRedirectTo: `${window.location.origin}/auth/callback`
                }
            });
            
            if (error) handleSupabaseError(error, 'sign up');
            return data;
        }, 3, 1000, 'sign up');
    },

    // Sign in with email and password
    async signIn(email: string, password: string) {
        return withRetry(async () => {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });
            
            if (error) handleSupabaseError(error, 'sign in');
            return data;
        }, 3, 1000, 'sign in');
    },

    // Sign out
    async signOut() {
        return withRetry(async () => {
            const { error } = await supabase.auth.signOut();
            if (error) handleSupabaseError(error, 'sign out');
        }, 2, 500, 'sign out');
    },

    // Get current user
    async getCurrentUser() {
        return withRetry(async () => {
            const { data: { user }, error } = await supabase.auth.getUser();
            if (error) handleSupabaseError(error, 'get current user');
            return user;
        }, 3, 1000, 'get current user');
    },

    // Update user metadata
    async updateUserMetadata(metadata: any) {
        return withRetry(async () => {
            const { data, error } = await supabase.auth.updateUser({
                data: metadata
            });
            
            if (error) handleSupabaseError(error, 'update user metadata');
            return data;
        }, 3, 1000, 'update user metadata');
    },

    // Listen to auth changes
    onAuthStateChange(callback: (event: string, session: any) => void) {
        return supabase.auth.onAuthStateChange(callback);
    }
};

// Database helper functions with enhanced error handling and retry logic
export const db = {
    // Generic select function
    async select<T>(table: string, options?: {
        columns?: string;
        filters?: Record<string, any>;
        orderBy?: { column: string; ascending?: boolean };
        limit?: number;
        offset?: number;
        single?: boolean;
    }) {
        return withRetry(async () => {
            let query = supabase.from(table).select(options?.columns || '*');
            
            if (options?.filters) {
                Object.entries(options.filters).forEach(([key, value]) => {
                    if (value !== null && value !== undefined) {
                        query = query.eq(key, value);
                    }
                });
            }
            
            if (options?.orderBy) {
                query = query.order(options.orderBy.column, { 
                    ascending: options.orderBy.ascending ?? true 
                });
            }
            
            if (options?.limit) {
                query = query.limit(options.limit);
            }
            
            if (options?.offset) {
                query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
            }
            
            if (options?.single) {
                const { data, error } = await query.single();
                if (error) handleSupabaseError(error, `select single from ${table}`);
                return data as T;
            } else {
                const { data, error } = await query;
                if (error) handleSupabaseError(error, `select from ${table}`);
                return data as T[];
            }
        }, 3, 1000, `select from ${table}`);
    },

    // Generic insert function
    async insert<T>(table: string, data: any) {
        return withRetry(async () => {
            const { data: result, error } = await supabase.from(table).insert(data).select();
            if (error) handleSupabaseError(error, `insert into ${table}`);
            return result as T[];
        }, 3, 1000, `insert into ${table}`);
    },

    // Generic update function
    async update<T>(table: string, id: string, updates: any) {
        return withRetry(async () => {
            const { data: result, error } = await supabase.from(table).update(updates).eq('id', id).select();
            if (error) handleSupabaseError(error, `update ${table}`);
            return result as T[];
        }, 3, 1000, `update ${table}`);
    },

    // Generic delete function
    async delete(table: string, id: string) {
        return withRetry(async () => {
            const { error } = await supabase.from(table).delete().eq('id', id);
            if (error) handleSupabaseError(error, `delete from ${table}`);
        }, 3, 1000, `delete from ${table}`);
    },

    // Generic upsert function
    async upsert<T>(table: string, data: any) {
        return withRetry(async () => {
            const { data: result, error } = await supabase.from(table).upsert(data).select();
            if (error) handleSupabaseError(error, `upsert into ${table}`);
            return result as T[];
        }, 3, 1000, `upsert into ${table}`);
    }
};

// Real-time subscriptions with enhanced error handling
export const realtime = {
    // Subscribe to table changes
    subscribe(table: string, callback: (payload: any) => void) {
        const channel = supabase.channel(`table-changes-${table}`)
            .on('postgres_changes', 
                { event: '*', schema: 'public', table },
                (payload) => {
                    try {
                        callback(payload);
                    } catch (error) {
                        console.error(`Error in realtime callback for ${table}:`, error);
                    }
                }
            )
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    console.log(`Successfully subscribed to ${table} changes`);
                } else if (status === 'CHANNEL_ERROR') {
                    console.error(`Failed to subscribe to ${table} changes`);
                }
            });
            
        return channel;
    },

    // Subscribe to specific record changes
    subscribeToRecord(table: string, id: string, callback: (payload: any) => void) {
        const channel = supabase.channel(`record-changes-${table}-${id}`)
            .on('postgres_changes',
                { event: '*', schema: 'public', table, filter: `id=eq.${id}` },
                (payload) => {
                    try {
                        callback(payload);
                    } catch (error) {
                        console.error(`Error in realtime callback for ${table} record ${id}:`, error);
                    }
                }
            )
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    console.log(`Successfully subscribed to ${table} record ${id} changes`);
                } else if (status === 'CHANNEL_ERROR') {
                    console.error(`Failed to subscribe to ${table} record ${id} changes`);
                }
            });
            
        return channel;
    },

    // Unsubscribe from all channels
    unsubscribe() {
        supabase.removeAllChannels();
    }
};

// Storage helper functions with enhanced error handling
export const storage = {
    // Upload file
    async upload(bucket: string, path: string, file: File) {
        return withRetry(async () => {
            const { data, error } = await supabase.storage
                .from(bucket)
                .upload(path, file, {
                    cacheControl: '3600',
                    upsert: false
                });
            
            if (error) handleSupabaseError(error, `upload to ${bucket}`);
            return data;
        }, 3, 2000, `upload to ${bucket}`);
    },

    // Get public URL
    getPublicUrl(bucket: string, path: string) {
        const { data } = supabase.storage
            .from(bucket)
            .getPublicUrl(path);
        
        return data.publicUrl;
    },

    // Download file
    async download(bucket: string, path: string) {
        return withRetry(async () => {
            const { data, error } = await supabase.storage
                .from(bucket)
                .download(path);
            
            if (error) handleSupabaseError(error, `download from ${bucket}`);
            return data;
        }, 3, 2000, `download from ${bucket}`);
    },

    // Delete file
    async delete(bucket: string, paths: string[]) {
        return withRetry(async () => {
            const { error } = await supabase.storage
                .from(bucket)
                .remove(paths);
            
            if (error) handleSupabaseError(error, `delete from ${bucket}`);
        }, 3, 1000, `delete from ${bucket}`);
    }
};

// Connection status monitoring
export const connectionMonitor = {
    // Get current connection status
    getStatus() {
        return {
            healthy: connectionHealth,
            lastCheck: lastHealthCheck,
            url: supabaseUrl
        };
    },
    
    // Force health check
    async checkHealth() {
        return await checkConnectionHealth();
    },
    
    // Start continuous monitoring
    startMonitoring(interval: number = HEALTH_CHECK_INTERVAL) {
        return setInterval(checkConnectionHealth, interval);
    }
};

// Export default client
export default supabase;
