import { supabase } from '@/shared/services/supabase';
import type { SystemSetting } from '@/shared/types/misc';

export class SettingsService {
    static async getAll(): Promise<SystemSetting[]> {
        const { data, error } = await supabase
            .from('system_settings')
            .select('*')
            .order('setting_key');

        if (error) throw error;
        return (data || []) as SystemSetting[];
    }

    static async updateValueById(id: string, value: string, userId?: string): Promise<void> {
        const { error } = await supabase
            .from('system_settings')
            .update({ setting_value: value, updated_by: userId || null })
            .eq('id', id);

        if (error) throw error;
    }

    static async updateMany(updates: Array<{ id: string; value: string; userId?: string }>): Promise<void> {
        if (!updates.length) return;
        const payload = updates.map(({ id, value, userId }) => ({
            id,
            setting_value: value,
            updated_by: userId || null,
        }));

        const { error } = await supabase
            .from('system_settings')
            .upsert(payload, { onConflict: 'id' });

        if (error) throw error;
    }

    static async updateValueByKey(key: string, value: string, userId?: string): Promise<void> {
        const { error } = await supabase
            .from('system_settings')
            .update({ setting_value: value, updated_by: userId || null })
            .eq('setting_key', key);

        if (error) throw error;
    }
}
