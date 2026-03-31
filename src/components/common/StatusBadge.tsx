import { ApplicationStatus } from '@/types';
import { getStatusClass, STATUS_LABELS } from '@/utils/formatters';

interface StatusBadgeProps {
    status: ApplicationStatus;
    size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
    const cls = getStatusClass(status);
    const textSize = size === 'sm' ? 'text-xs' : 'text-xs';
    return (
        <span className={`${cls} ${textSize}`}>
            {STATUS_LABELS[status] || status}
        </span>
    );
}
