import { supabase } from '@/shared/services/supabase';
import type { Application } from '@/shared/types/application';

export class ApplicationRepository {
    private static collection = 'applications';

    static async getAll(): Promise<Application[]> {
        const { data, error } = await supabase.from(this.collection).select('*');
        if (error) throw error;
        return (data || []).map(d => ({ id: d.id, ...d } as Application));
    }

    static async getByUserId(uid: string): Promise<Application[]> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*')
            .eq('applicant_id', uid);
        if (error) throw error;
        return (data || []).map(d => ({ id: d.id, ...d } as Application));
    }

    static async getById(id: string): Promise<Application | null> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*')
            .eq('id', id)
            .single();
        if (error) {
            if (error.code === 'PGRST116') return null;
            throw error;
        }
        return data as Application;
    }

    static async update(id: string, patch: Record<string, any>): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .update({
                ...patch,
                updated_at: new Date().toISOString()
            })
            .eq('id', id);
        if (error) throw error;
    }

    static async submit(appData: any, positionId: string): Promise<string> {
        const timestamp = new Date().toISOString();

        // 1. Insert Application Data
        const { data: appResult, error: appError } = await supabase
            .from(this.collection)
            .insert([{
                ...appData,
                applied_at: timestamp,
                updated_at: timestamp,
            }])
            .select('id')
            .single();
        
        if (appError) throw appError;
        const appId = appResult?.id;

        // 2. Increment Position Count (non-critical)
        try {
            const { data: position } = await supabase
                .from('positions')
                .select('applicant_count')
                .eq('id', positionId)
                .single();
            
            const newCount = (position?.applicant_count || 0) + 1;
            await supabase
                .from('positions')
                .update({ applicant_count: newCount })
                .eq('id', positionId);
        } catch (err) {
            console.warn('[ApplicationRepository] Failed to update position count:', err);
        }

        // 3. Add Initial Status History (non-critical)
        try {
            await supabase
                .from('status_history')
                .insert([{
                    application_id: appId,
                    from_status: null,
                    to_status: 'APPLIED',
                    changed_by: null, // TODO: pass real applicant UUID if available
                    notes: 'Initial submission',
                    changed_at: timestamp
                }]);
        } catch (err) {
            console.warn('[ApplicationRepository] Failed to add status history:', err);
        }

        return appId || '';
    }

    static async delete(id: string): Promise<void> {
        // Delete application
        const { error: deleteError } = await supabase
            .from(this.collection)
            .delete()
            .eq('id', id);
        
        if (deleteError) throw deleteError;

        // Delete associated status history (non-critical)
        try {
            await supabase
                .from('status_history')
                .delete()
                .eq('application_id', id);
        } catch (err) {
            console.warn('[ApplicationRepository] Failed to delete status history:', err);
        }
    }
}
