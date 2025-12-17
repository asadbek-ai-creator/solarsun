interface PaymentProgressProps {
    totalValue: number;
    paidAmount: number;
    showDetails?: boolean;
}

export default function PaymentProgress({ totalValue, paidAmount, showDetails = true }: PaymentProgressProps) {
    const progress = totalValue > 0 ? Math.min((paidAmount / totalValue) * 100, 100) : 0;
    const remaining = Math.max(totalValue - paidAmount, 0);

    return (
        <div>
            <div className="progress">
                <div className="progress-bar" style={{ width: `${progress}%` }}></div>
            </div>

            {showDetails && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--spacing-sm)', fontSize: '0.875rem' }}>
                    <span style={{ color: 'var(--color-success)', fontWeight: '600' }}>
                        Paid: ${paidAmount.toLocaleString()}
                    </span>
                    <span style={{ fontWeight: '700', color: 'var(--color-text-primary)' }}>
                        {Math.round(progress)}%
                    </span>
                    <span style={{ color: 'var(--color-text-secondary)', fontWeight: '600' }}>
                        Remaining: ${remaining.toLocaleString()}
                    </span>
                </div>
            )}
        </div>
    );
}
