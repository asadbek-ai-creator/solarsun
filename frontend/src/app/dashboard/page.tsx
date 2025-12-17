'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import type { DashboardStats } from '@/types';
import StatCard from '@/components/StatCard';
import AlertCard from '@/components/AlertCard';
import { useLanguage } from '@/context/LanguageContext';

export default function DashboardPage() {
    const { t } = useLanguage();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const data = await api.getDashboardStats();
            setStats(data);
        } catch (err: any) {
            setError(err.response?.data?.error || t('dashboard.failed_to_load'));
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    if (error) {
        return (
            <AlertCard
                type="error"
                title={t('common.error')}
                message={error}
            />
        );
    }

    if (!stats) {
        return null;
    }

    return (
        <div className="fade-in">
            <div style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <h1 style={{ fontSize: '2.5rem', marginBottom: 'var(--spacing-sm)' }}>
                    {t('dashboard.title')}
                </h1>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.1rem' }}>
                    {t('dashboard.welcome')}
                </p>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-4" style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <StatCard
                    title={t('dashboard.total_estimated_income')}
                    value={`$${stats.totalEstimatedIncome.toLocaleString()}`}
                    icon="💰"
                    color="primary"
                />
                <StatCard
                    title={t('dashboard.active_projects')}
                    value={stats.activeProjects}
                    icon="🚀"
                    color="success"
                />
                <StatCard
                    title={t('dashboard.completed_projects')}
                    value={stats.completedProjects}
                    icon="✅"
                    color="accent"
                />
                <StatCard
                    title={t('dashboard.inventory_health')}
                    value={stats.inventoryHealth === 'Good' ? t('common.good') : stats.inventoryHealth === 'Warning' ? t('common.warning') : t('common.critical')}
                    icon="📦"
                    color={stats.inventoryHealth === 'Good' ? 'success' : stats.inventoryHealth === 'Warning' ? 'warning' : 'primary'}
                />
            </div>

            <div className="grid grid-cols-2" style={{ gap: 'var(--spacing-xl)' }}>
                {/* Low Stock Alerts */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">📦 {t('dashboard.low_stock_alerts')}</h3>
                        <span className="badge badge-warning">{stats.lowStockCount} {t('dashboard.items')}</span>
                    </div>
                    <div className="card-body">
                        {stats.lowStockItems.length === 0 ? (
                            <p style={{ color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>
                                {t('dashboard.all_inventory_good')}
                            </p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                                {stats.lowStockItems.slice(0, 5).map((item) => (
                                    <div
                                        key={item.id}
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: 'var(--spacing-md)',
                                            background: 'var(--color-bg-tertiary)',
                                            borderRadius: 'var(--radius-md)',
                                            borderLeft: '3px solid var(--color-warning)',
                                        }}
                                    >
                                        <div>
                                            <strong style={{ color: 'var(--color-text-primary)' }}>{item.name}</strong>
                                            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                                                {item.category}
                                            </p>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--color-warning)' }}>
                                                {item.currentStock} {item.unit}
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                                {t('dashboard.min')}: {item.minLevel}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Brigade Status */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">👷 {t('dashboard.brigade_status')}</h3>
                        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                            <span className="badge badge-success">{stats.brigades.free} {t('dashboard.free')}</span>
                            <span className="badge badge-warning">{stats.brigades.busy} {t('dashboard.busy')}</span>
                        </div>
                    </div>
                    <div className="card-body">
                        <div style={{ display: 'flex', gap: 'var(--spacing-2xl)', alignItems: 'center', justifyContent: 'center', padding: 'var(--spacing-xl)' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '3rem', fontWeight: '700', color: 'var(--color-success)' }}>
                                    {stats.brigades.free}
                                </div>
                                <div style={{ fontSize: '1rem', color: 'var(--color-text-secondary)', marginTop: 'var(--spacing-sm)' }}>
                                    {t('dashboard.free_teams')}
                                </div>
                            </div>
                            <div style={{ width: '2px', height: '80px', background: 'var(--color-border)' }}></div>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '3rem', fontWeight: '700', color: 'var(--color-warning)' }}>
                                    {stats.brigades.busy}
                                </div>
                                <div style={{ fontSize: '1rem', color: 'var(--color-text-secondary)', marginTop: 'var(--spacing-sm)' }}>
                                    {t('dashboard.busy_teams')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Payments */}
            {stats.recentPayments.length > 0 && (
                <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
                    <div className="card-header">
                        <h3 className="card-title">💳 {t('dashboard.recent_payments')}</h3>
                    </div>
                    <div className="card-body">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                            {stats.recentPayments.map((payment) => (
                                <div
                                    key={payment.id}
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: 'var(--spacing-md)',
                                        background: 'var(--color-bg-tertiary)',
                                        borderRadius: 'var(--radius-md)',
                                    }}
                                >
                                    <div>
                                        <strong style={{ color: 'var(--color-text-primary)' }}>{payment.clientName}</strong>
                                        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                                            {new Date(payment.paymentDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--color-success)' }}>
                                        +${payment.amount.toLocaleString()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
