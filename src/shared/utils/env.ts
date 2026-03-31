// Environment variable validation and configuration

interface EnvConfig {
  supabase: {
    url: string;
    anonKey: string;
  };
  api: {
    baseUrl: string;
    timeout: number;
  };
  app: {
    name: string;
    version: string;
    environment: 'development' | 'staging' | 'production';
    debug: boolean;
  };
}

// Required environment variables (Supabase only)
const requiredEnvVars = {
  VITE_SUPABASE_URL: 'Supabase URL',
  VITE_SUPABASE_ANON_KEY: 'Supabase Anon Key',
} as const;

// Optional environment variables with defaults
const optionalEnvVars = {
  VITE_API_BASE_URL: '/api',
  VITE_API_TIMEOUT: '10000',
  VITE_APP_NAME: 'Recruitment360',
  VITE_APP_VERSION: '1.0.0',
} as const;

// Validate required environment variables
function validateEnv(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const [envVar, description] of Object.entries(requiredEnvVars)) {
    const value = import.meta.env[envVar];
    if (!value || value.trim() === '') {
      errors.push(`Missing required environment variable: ${envVar} (${description})`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// Get environment configuration
export function getEnvConfig(): EnvConfig {
  const validation = validateEnv();
  
  if (!validation.isValid && import.meta.env.DEV) {
    console.warn('Environment validation warnings:', validation.errors);
  }
  
  const supabase = {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  };

  const api = {
    baseUrl: import.meta.env.VITE_API_BASE_URL || optionalEnvVars.VITE_API_BASE_URL,
    timeout: parseInt(import.meta.env.VITE_API_TIMEOUT || optionalEnvVars.VITE_API_TIMEOUT, 10),
  };

  const app = {
    name: import.meta.env.VITE_APP_NAME || optionalEnvVars.VITE_APP_NAME,
    version: import.meta.env.VITE_APP_VERSION || optionalEnvVars.VITE_APP_VERSION,
    environment: (import.meta.env.MODE as 'development' | 'staging' | 'production') || 'development',
    debug: import.meta.env.DEV,
  };

  return {
    supabase,
    api,
    app,
  };
}

// Check if Supabase is properly configured
export function isSupabaseConfigured(): boolean {
  const config = getEnvConfig();
  return !!(config.supabase.url && config.supabase.anonKey);
}

// Get safe environment info for display
export function getEnvInfo() {
  const config = getEnvConfig();
  return {
    environment: config.app.environment,
    appName: config.app.name,
    version: config.app.version,
    supabaseConfigured: isSupabaseConfigured(),
    debug: config.app.debug,
  };
}

// Export singleton instance
export const envConfig = getEnvConfig();
export const envInfo = getEnvInfo();
