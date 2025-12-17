interface StatCardProps {
    title: string;
    value: string | number;
    icon: string;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    color?: 'primary' | 'success' | 'warning' | 'accent';
}

export default function StatCard({ title, value, icon, trend, color = 'primary' }: StatCardProps) {
    const colorClasses = {
        primary: 'stat-card-primary',
        success: 'stat-card-success',
        warning: 'stat-card-warning',
        accent: 'stat-card-accent',
    };

    return (
        <div className={`card ${colorClasses[color]}`} style={{ height: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <p className="text-sm" style={{ color: 'var(--color-text-secondary)', marginBottom: '0.25rem' }}>
                        {title}
                    </p>
                    <h3 style={{ fontSize: '2rem', fontWeight: '700', margin: '0.5rem 0' }}>
                        {value}
                    </h3>
                    {trend && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.875rem' }}>
                            <span style={{ color: trend.isPositive ? 'var(--color-success)' : 'var(--color-error)' }}>
                                {trend.isPositive ? '↑' : '↓'} {trend.value}%
                            </span>
                            <span style={{ color: 'var(--color-text-secondary)' }}>vs last month</span>
                        </div>
                    )}
                </div>
                <div style={{ fontSize: '2.5rem', opacity: '0.7' }}>{icon}</div>
            </div>
        </div>
    );
}
