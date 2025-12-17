interface AlertCardProps {
    title: string;
    message: string;
    type: 'success' | 'warning' | 'error';
    icon?: string;
}

export default function AlertCard({ title, message, type, icon }: AlertCardProps) {
    const alertClass = `alert alert-${type}`;
    const defaultIcons = {
        success: '✓',
        warning: '⚠',
        error: '✕',
    };

    return (
        <div className={alertClass}>
            <div style={{ fontSize: '1.5rem' }}>{icon || defaultIcons[type]}</div>
            <div style={{ flex: 1 }}>
                <strong>{title}</strong>
                <p style={{ margin: '0.25rem 0 0 0', opacity: 0.9 }}>{message}</p>
            </div>
        </div>
    );
}
