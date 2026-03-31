import { supabase } from '@/shared/services/supabase';
import type { StatusHistoryEntry } from '@/shared/types/application';

export class StatusHistoryRepository {
    private static collection = 'status_history';

    static async getByApplicationId(applicationId: string): Promise<StatusHistoryEntry[]> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*')
            .eq('application_id', applicationId)
            .order('changed_at', { ascending: true });
        if (error) throw error;
        return (data || []) as StatusHistoryEntry[];
    }

    static async add(entry: Partial<StatusHistoryEntry>): Promise<string> {
        const { data: result, error } = await supabase
            .from(this.collection)
            .insert([{
                ...entry,
                changed_at: new Date().toISOString()
            }])
            .select('id')
            .single();
        if (error) throw error;
        return result?.id || '';
    }
}
