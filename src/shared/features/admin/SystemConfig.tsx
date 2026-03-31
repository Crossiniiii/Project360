import { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/common/Toast';
import { Settings, Save, SlidersHorizontal, ShieldCheck } from 'lucide-react';
import { SettingsService } from '@/shared/services/SettingsService';
import type { SystemSetting } from '@/shared/types/misc';
import { useAuthStore } from '@/shared/store/authStore';

const SpinnerIcon = ({ size = 'md' }: { size?: 'sm' | 'md' }) => (
    <span
        className={`inline-block animate-spin rounded-full border-2 border-t-transparent border-primary-500 ${
            size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'
        }`}
    />
);

const InlineLoader = ({ label }: { label?: string }) => (
    <div className="flex items-center gap-2 text-surface-500 text-sm">
        <SpinnerIcon />
        {label && <span>{label}</span>}
    </div>
);

export function SystemConfig() {
    const { success, error } = useToast();
    const { user } = useAuthStore();
    const [settings, setSettings] = useState<SystemSetting[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let isMounted = true;
        (async () => {
            try {
                const data = await SettingsService.getAll();
                if (isMounted) setSettings(data);
            } catch (err) {
                console.error('[SystemConfig] Failed to load settings:', err);
                error('Error', 'Unable to load system settings.');
            } finally {
                if (isMounted) setLoading(false);
            }
        })();
        return () => { isMounted = false; };
    }, [error]);

    const updateSetting = (id: string, value: string) => {
        setSettings(s => s.map(x => x.id === id ? { ...x, setting_value: value } : x));
    };

    const handleSave = () => {
        if (!settings.length) return;
        setSaving(true);
        SettingsService.updateMany(settings.map(s => ({ id: s.id, value: s.setting_value, userId: user?.id })))
            .then(() => success('Saved', 'System configuration has been updated.'))
            .catch(err => {
                console.error('[SystemConfig] Failed to save settings:', err);
                error('Error', 'Unable to save changes.');
            })
            .finally(() => setSaving(false));
    };

    const prettyName = (key: string) => key.split('_').join(' ');

    const renderBody = useMemo(() => {
        if (loading) {
            return (
                <div className="flex items-center justify-center py-16">
                    <InlineLoader label="Loading settings" />
                </div>
            );
        }

        if (!settings.length) {
            return (
                <div className="flex items-center justify-center py-16 text-surface-500 text-sm">
                    No settings found.
                </div>
            );
        }

        return settings.map(s => (
            <div key={s.id} className="flex items-start gap-4 px-6 py-4 border-b border-surface-100 last:border-b-0 hover:bg-surface-50/70 transition-colors">
                <div className="flex-1 min-w-0">
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-surface-500 flex items-center gap-2">
                        <SlidersHorizontal size={12} className="text-primary-600" />
                        {prettyName(s.setting_key)}
                    </p>
                    <p className="text-sm text-surface-600 mt-1">{s.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-44 justify-end">
                    {s.setting_type === 'boolean' ? (
                        <button
                            onClick={() => updateSetting(s.id, s.setting_value === 'true' ? 'false' : 'true')}
                            className={`relative w-12 h-6 rounded-full transition-all ${s.setting_value === 'true' ? 'bg-primary-500' : 'bg-surface-400'}`}
                        >
                            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${s.setting_value === 'true' ? 'right-1' : 'left-1'}`} />
                        </button>
                    ) : (
                        <input
                            type={s.setting_type === 'number' ? 'number' : 'text'}
                            value={s.setting_value}
                            onChange={e => updateSetting(s.id, e.target.value)}
                            className="w-full px-3 py-1.5 bg-white border border-surface-300 rounded-sm text-sm text-surface-900 focus:outline-none focus:border-primary-500 text-right"
                        />
                    )}
                </div>
            </div>
        ));
    }, [loading, settings]);

    return (
        <div className="p-8 max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-black text-surface-900 flex items-center gap-3 tracking-tight">
                        <Settings size={24} className="text-primary-600" />
                        System Configuration
                    </h1>
                    <p className="text-surface-500 mt-1">Manage system-wide settings and runtime parameters.</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-50 border border-primary-200 text-primary-700 text-[10px] font-black uppercase tracking-[0.18em] rounded-sm">
                        <ShieldCheck size={12} />
                        Policy Managed
                    </span>
                    <button
                        onClick={handleSave}
                        disabled={saving || loading}
                        className="premium-btn px-4 py-2.5 text-sm inline-flex items-center gap-2 disabled:opacity-50"
                    >
                        {saving ? <SpinnerIcon size="sm" /> : <Save size={14} />}
                        {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                </div>
            </div>

            <div className="bg-white border border-surface-200 rounded-xl shadow-sm overflow-hidden">
                {renderBody}
            </div>
        </div>
    );
}
