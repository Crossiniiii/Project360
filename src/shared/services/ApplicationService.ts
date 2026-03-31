import { supabase } from '@/shared/services/supabase';
import type { Position } from '@/shared/types/position';
import type { Application, StatusHistoryEntry } from '@/shared/types/application';
import { NotificationService } from './NotificationService';
import { AuditService } from './AuditService';

export class ApplicationService {
    /**
     * Ensure user exists in database, create if not present
     */
    private static async ensureUserExists(userId: string, fullName: string, email: string) {
        try {
            // Check if user exists
            const { error: checkError } = await supabase
                .from('users')
                .select('id')
                .eq('id', userId)
                .single();

            if (checkError && checkError.code === 'PGRST116') {
                // User doesn't exist, create them
                const { error: insertError } = await supabase
                    .from('users')
                    .insert({
                        id: userId,
                        full_name: fullName,
                        email: email,
                        role: 'applicant',
                        is_active: true,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                        last_login: new Date().toISOString(),
                        failed_login_attempts: 0,
                        email_verified: true, // Auto-verify for now
                    });

                if (insertError) {
                    console.error('Failed to create user record:', insertError);
                    throw new Error('Failed to create user profile. Please try again.');
                }
            } else if (checkError) {
                throw checkError;
            }
        } catch (error) {
            console.error('Error ensuring user exists:', error);
            throw error;
        }
    }

    static async submit(payload: {
        applicant_id: string;
        applicant_name: string;
        applicant_email: string;
        position: Position;
        resume_base64: string;
        resume_name: string;
        pis: any;
    }) {
        if (!payload.applicant_id || !payload.position.id) {
            throw new Error("Missing required application fields.");
        }

        // Check if user exists in database, create if not
        await this.ensureUserExists(payload.applicant_id, payload.applicant_name, payload.applicant_email);

        const appData = {
            applicant_id: payload.applicant_id,
            applicant_name: payload.applicant_name,
            applicant_email: payload.applicant_email,
            position_id: payload.position.id,
            position_title: payload.position.title,
            department: payload.position.department,
            current_status: 'APPLIED',
            resume_url: payload.resume_base64,
            resume_name: payload.resume_name,
            pis: payload.pis,
            applied_at: new Date().toISOString(), // Use applied_at instead of created_at
            updated_at: new Date().toISOString()
        };

        const { data, error } = await supabase
            .from('applications')
            .insert([appData])
            .select()
            .single();
        
        if (error) throw error;
        
        await NotificationService.create({
            user_id: 'system',
            title: 'New Application',
            message: `${payload.applicant_name} has applied for ${payload.position.title}`,
            type: 'new_application' as any, // Changed from notification_type to type
            is_read: false
        });

        await AuditService.logAction({
            action: 'APPLICATION_SUBMIT',
            resource_type: 'APPLICATION',
            user_id: payload.applicant_id,
            user_name: payload.applicant_name,
            user_role: 'applicant',
            success: true,
            details: {
                position_id: payload.position.id,
                position_title: payload.position.title
            }
        });

        return { id: data?.id, ...appData };
    }

    static async getMyJourney(uid: string) {
        const { data, error } = await supabase
            .from('applications')
            .select(`
                id,
                applicant_id,
                applicant_name,
                applicant_email,
                position_id,
                position_title,
                department,
                queue_number,
                queue_type,
                current_status,
                resume_url,
                resume_name,
                assigned_recruiter_id,
                assigned_recruiter_name,
                assigned_interview_room_id,
                assigned_interview_room_name,
                applied_at,
                approved_at,
                interview_completed_at,
                hired_at,
                updated_at,
                assessment_score,
                interview_notes,
                final_interview_notes,
                interview_room,
                interviewer_name,
                interview_grading,
                pis
            `)
            .eq('applicant_id', uid)
            .order('applied_at', { ascending: false });
        
        if (error) throw error;
        return (data || []) as Application[];
    }

    static async getAll(): Promise<Application[]> {
        try {
            console.log('[ApplicationService] Starting simplified getAll query...');
            
            // First test basic Supabase connection
            console.log('[ApplicationService] Testing Supabase connection...');
            const { error: testError } = await supabase
                .from('positions')
                .select('count')
                .limit(1);
            
            if (testError) {
                console.error('[ApplicationService] Connection test failed:', testError);
                throw new Error(`Database connection failed: ${testError.message}`);
            }
            
            console.log('[ApplicationService] Connection test passed');
            
            // Try the applications query with minimal fields first
            const { data, error } = await supabase
                .from('applications')
                .select('id, applicant_name, applicant_email, current_status, applied_at')
                .order('applied_at', { ascending: false })
                .limit(10);
            
            if (error) {
                console.error('[ApplicationService] Applications query error:', error);
                console.error('[ApplicationService] Error details:', {
                    message: error.message,
                    code: error.code,
                    details: error.details,
                    hint: error.hint
                });
                
                // If it's a permissions issue, provide a helpful message
                if (error?.code === '42501' || error?.message?.includes('permission')) {
                    throw new Error('Permission denied. Please check your Supabase RLS policies.');
                }
                
                throw error;
            }
            
            console.log('[ApplicationService] Successfully loaded', data?.length || 0, 'applications');
            
            // Return the basic data for now to avoid type issues
            return (data || []).map(app => ({
                ...app,
                // Add required fields with defaults to match Application interface
                applicant_id: '',
                position_id: '',
                position_title: '',
                department: '',
                queue_number: undefined,
                queue_type: undefined,
                resume_url: undefined,
                resume_name: undefined,
                assigned_recruiter_id: undefined,
                assigned_recruiter_name: undefined,
                assigned_interview_room_id: undefined,
                assigned_interview_room_name: undefined,
                approved_at: undefined,
                interview_completed_at: undefined,
                hired_at: undefined,
                updated_at: app.applied_at,
                assessment_score: undefined,
                interview_notes: undefined,
                final_interview_notes: undefined,
                interview_room: undefined,
                interviewer_name: undefined,
                interview_grading: undefined,
                pis: undefined
            })) as unknown as Application[];
            
        } catch (error: any) {
            console.error('[ApplicationService] getAll failed:', error);
            
            // Check for common issues
            if (error?.message?.includes('Missing Supabase environment variables')) {
                throw new Error('Supabase is not configured. Please check your .env file.');
            }
            
            if (error?.message?.includes('connection')) {
                throw new Error('Cannot connect to database. Please check your internet connection.');
            }
            
            throw error;
        }
    }

    static async getById(id: string): Promise<Application | null> {
        const { data, error } = await supabase
            .from('applications')
            .select(`
                id,
                applicant_id,
                applicant_name,
                applicant_email,
                position_id,
                position_title,
                department,
                queue_number,
                queue_type,
                current_status,
                resume_url,
                resume_name,
                assigned_recruiter_id,
                assigned_recruiter_name,
                assigned_interview_room_id,
                assigned_interview_room_name,
                applied_at,
                approved_at,
                interview_completed_at,
                hired_at,
                updated_at,
                assessment_score,
                interview_notes,
                final_interview_notes,
                interview_room,
                interviewer_name,
                interview_grading,
                pis
            `)
            .eq('id', id)
            .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        return data as Application | null;
    }

    static async updateStatus(payload: {
        id: string;
        fromStatus?: string;
        toStatus: string;
        changedByName: string;
        reason?: string;
        patch?: Record<string, any>;
    }) {
        const { error: updateError } = await supabase
            .from('applications')
            .update({
                ...payload.patch,
                current_status: payload.toStatus,
                updated_at: new Date().toISOString()
            })
            .eq('id', payload.id);
        
        if (updateError) throw updateError;

        const historyData: Omit<StatusHistoryEntry, 'id'> = {
            application_id: payload.id,
            from_status: (payload.fromStatus || null) as any,
            to_status: payload.toStatus as any,
            changed_by: null, // TODO: pass real recruiter UUID from authStore
            notes: payload.reason || '',
            changed_at: new Date().toISOString()
        };

        const { error: historyError } = await supabase
            .from('status_history')
            .insert([historyData as any]);
        
        if (historyError) throw historyError;

        const application = await ApplicationService.getById(payload.id);
        if (application?.applicant_id) {
            await NotificationService.create({
                user_id: application.applicant_id,
                title: 'Status Updated',
                message: `Your application status has been updated to ${payload.toStatus}`,
                type: 'status_change' as any,
                is_read: false
            });
        }

        await AuditService.logAction({
            action: 'STATUS_UPDATE',
            resource_type: 'APPLICATION',
            user_id: payload.id,
            user_name: payload.changedByName,
            user_role: 'recruiter',
            success: true,
            details: {
                application_id: payload.id,
                from_status: payload.fromStatus,
                to_status: payload.toStatus,
                reason: payload.reason
            }
        });
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('applications')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
    }

    static async getByPosition(positionId: string): Promise<Application[]> {
        const { data, error } = await supabase
            .from('applications')
            .select('*')
            .eq('position_id', positionId);
        
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as Application));
    }

    static async getByStatus(status: string): Promise<Application[]> {
        const { data } = await supabase
            .from('applications')
            .select('*')
            .eq('current_status', status);
        return (data || []).map(doc => ({ id: doc.id, ...doc } as Application));
    }

    static async updateMultiple(updates: Array<{ id: string; data: Partial<Application> }>): Promise<void> {
        // Update each application individually using Supabase
        for (const { id, data } of updates) {
            await supabase
                .from('applications')
                .update({ ...data, updated_at: new Date().toISOString() })
                .eq('id', id);
        }
    }

    static async getStatusHistoryForApplications(applicationIds: string[]): Promise<StatusHistoryEntry[]> {
        if (!applicationIds.length) return [];

        const { data, error } = await supabase
            .from('status_history')
            .select('*')
            .in('application_id', applicationIds);

        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as StatusHistoryEntry));
    }
}
