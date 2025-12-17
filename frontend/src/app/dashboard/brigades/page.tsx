'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';
import type { Brigade } from '@/types';
import AlertCard from '@/components/AlertCard';
import ConfirmationModal from '@/components/ConfirmationModal';

export default function BrigadesPage() {
    const { t } = useLanguage();
    const [brigades, setBrigades] = useState<Brigade[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);

    // Form State
    const [newBrigade, setNewBrigade] = useState({
        name: '',
        leaderName: '',
        phoneNumber: '',
        positions: '',
        members: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [brigadeToDelete, setBrigadeToDelete] = useState<string | null>(null);

    useEffect(() => {
        fetchBrigades();
    }, []);

    const fetchBrigades = async () => {
        try {
            const data = await api.getAllBrigades();
            setBrigades(data);
        } catch (err: any) {
            setError(err.response?.data?.error || t('brigades.failed_to_load'));
        } finally {
            setLoading(false);
        }
    };

    const router = useRouter();
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    const handleToggleStatus = async (brigadeId: string, currentStatus: string) => {
        const newStatus = currentStatus === 'FREE' ? 'BUSY' : 'FREE';
        setUpdatingId(brigadeId);

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/brigades/${brigadeId}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ status: newStatus }),
            });

            if (!response.ok) {
                throw new Error('Failed to update status');
            }

            await fetchBrigades();
            router.refresh();
        } catch (err) {
            console.error('Error updating status:', err);
            alert(t('brigades.failed_to_delete'));
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDeleteClick = (brigadeId: string) => {
        setBrigadeToDelete(brigadeId);
    };

    const handleDeleteConfirm = async () => {
        if (!brigadeToDelete) return;

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/brigades/${brigadeToDelete}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to delete brigade');
            }

            await fetchBrigades();
            router.refresh();
            setBrigadeToDelete(null);
        } catch (err: any) {
            console.error('Error deleting brigade:', err);
            alert(err.message || t('brigades.failed_to_delete'));
            setBrigadeToDelete(null);
        }
    };

    const handleEdit = (brigadeId: string) => {
        router.push(`/dashboard/brigades/edit/${brigadeId}`);
    };


    const handleAddBrigade = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.createBrigade({
                name: newBrigade.name,
                leaderName: newBrigade.leaderName || undefined,
                phoneNumber: newBrigade.phoneNumber || undefined,
                positions: newBrigade.positions || undefined,
                members: newBrigade.members ? Number(newBrigade.members) : 1,
            });
            setShowAddModal(false);
            setNewBrigade({ name: '', leaderName: '', phoneNumber: '', positions: '', members: '' });
            fetchBrigades();
        } catch (err: any) {
            alert(err.response?.data?.error || t('brigades.failed_to_create'));
        } finally {
            setSubmitting(false);
        }
    };

    const freeBrigades = brigades.filter(b => b.status === 'FREE');
    const busyBrigades = brigades.filter(b => b.status === 'BUSY');

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-2xl)' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: 'var(--spacing-sm)' }}>{t('brigades.title')}</h1>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.1rem' }}>
                        {t('brigades.subtitle')}
                    </p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                    {t('brigades.add_brigade')}
                </button>
            </div>

            {error && (
                <AlertCard type="error" title="Error" message={error} />
            )}

            {/* Status Summary */}
            <div className="grid grid-cols-2" style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <div className="card" style={{ borderLeft: '4px solid var(--color-success)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-sm)' }}>
                                {t('brigades.free_brigades')}
                            </p>
                            <h2 style={{ fontSize: '3rem', margin: 0, color: 'var(--color-success)' }}>
                                {freeBrigades.length}
                            </h2>
                        </div>
                        <div style={{ fontSize: '4rem', opacity: 0.3 }}>✓</div>
                    </div>
                </div>

                <div className="card" style={{ borderLeft: '4px solid var(--color-warning)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-sm)' }}>
                                {t('brigades.busy_brigades')}
                            </p>
                            <h2 style={{ fontSize: '3rem', margin: 0, color: 'var(--color-warning)' }}>
                                {busyBrigades.length}
                            </h2>
                        </div>
                        <div style={{ fontSize: '4rem', opacity: 0.3 }}>⚡</div>
                    </div>
                </div>
            </div>

            {/* Brigades Grid */}
            <div>
                <h3 style={{ marginBottom: 'var(--spacing-lg)' }}>{t('brigades.all_teams')}</h3>
                <div className="grid grid-cols-2" style={{ gap: 'var(--spacing-lg)' }}>
                    {brigades.length === 0 ? (
                        <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 'var(--spacing-2xl)' }}>
                            <p style={{ fontSize: '3rem', marginBottom: 'var(--spacing-md)' }}>👷</p>
                            <h3>{t('brigades.no_brigades')}</h3>
                            <p style={{ color: 'var(--color-text-secondary)' }}>
                                {t('brigades.add_first_brigade')}
                            </p>
                        </div>
                    ) : (
                        brigades.map((brigade) => {
                            const isBusy = brigade.status === 'BUSY';
                            // updatingId is accessed directly in the button, but defining it here for clarity if needed, 
                            // though I used updatingId === brigade.id directly in the button in previous step.
                            // Let's just leave it as is since I used state directly.
                            return (
                                <div
                                    key={brigade.id}
                                    className="card"
                                    onClick={() => router.push(`/dashboard/brigades/${brigade.id}`)}
                                    style={{
                                        borderLeft: `4px solid ${isBusy ? 'var(--color-warning)' : 'var(--color-success)'}`,
                                        cursor: 'pointer',
                                        transition: 'transform 0.2s, box-shadow 0.2s'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = 'none';
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 'var(--spacing-md)' }}>
                                        <div>
                                            <h3 style={{ margin: 0, marginBottom: 'var(--spacing-xs)' }}>{brigade.name}</h3>
                                            <p style={{ color: 'var(--color-text-secondary)', margin: 0, fontSize: '0.9rem' }}>
                                                👥 {brigade.members} {t('brigades.members')}
                                            </p>
                                            {brigade.leaderName && (
                                                <p style={{ color: 'var(--color-text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
                                                    👤 {brigade.leaderName}
                                                </p>
                                            )}
                                            {brigade.phoneNumber && (
                                                <p style={{ color: 'var(--color-text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
                                                    📞 {brigade.phoneNumber}
                                                </p>
                                            )}
                                            {brigade.positions && (
                                                <p style={{ color: 'var(--color-text-secondary)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
                                                    💼 {brigade.positions}
                                                </p>
                                            )}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                                            {/* Edit Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEdit(brigade.id);
                                                }}
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: '#6b7280', transition: 'color 0.2s' }}
                                                onMouseEnter={(e) => e.currentTarget.style.color = '#3b82f6'}
                                                onMouseLeave={(e) => e.currentTarget.style.color = '#6b7280'}
                                                title="Edit brigade"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                                </svg>
                                            </button>

                                            {/* Delete Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteClick(brigade.id);
                                                }}
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: '#6b7280', transition: 'color 0.2s' }}
                                                onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
                                                onMouseLeave={(e) => e.currentTarget.style.color = '#6b7280'}
                                                title="Delete brigade"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <polyline points="3 6 5 6 21 6"></polyline>
                                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                                    <line x1="10" y1="11" x2="10" y2="17"></line>
                                                    <line x1="14" y1="11" x2="14" y2="17"></line>
                                                </svg>
                                            </button>

                                            {/* Status Badge */}
                                            <span className={`badge ${isBusy ? 'badge-warning' : 'badge-success'}`}>
                                                {isBusy ? t('brigades.status_busy') : t('brigades.status_free')}
                                            </span>
                                        </div>
                                    </div>


                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Add Brigade Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 'var(--spacing-xl)' }}>{t('brigades.add_new_brigade')}</h2>

                        <form onSubmit={handleAddBrigade}>
                            <div className="input-group">
                                <label className="label">{t('brigades.brigade_name')}</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={newBrigade.name}
                                    onChange={(e) => setNewBrigade({ ...newBrigade, name: e.target.value })}
                                    required
                                    placeholder="Team Alpha"
                                />
                            </div>

                            <div className="input-group">
                                <label className="label">{t('brigades.leader_name')}</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={newBrigade.leaderName}
                                    onChange={(e) => setNewBrigade({ ...newBrigade, leaderName: e.target.value })}
                                    placeholder="John Smith"
                                />
                            </div>

                            <div className="input-group">
                                <label className="label">{t('brigades.phone_number')}</label>
                                <input
                                    type="tel"
                                    className="input"
                                    value={newBrigade.phoneNumber}
                                    onChange={(e) => setNewBrigade({ ...newBrigade, phoneNumber: e.target.value })}
                                    placeholder="+998 90 123 45 67"
                                />
                            </div>

                            <div className="input-group">
                                <label className="label">{t('brigades.positions')}</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={newBrigade.positions}
                                    onChange={(e) => setNewBrigade({ ...newBrigade, positions: e.target.value })}
                                    placeholder="2 Electricians, 1 Helper"
                                />
                            </div>

                            <div className="input-group">
                                <label className="label">{t('brigades.number_of_members')}</label>
                                <input
                                    type="number"
                                    className="input"
                                    value={newBrigade.members}
                                    onChange={(e) => setNewBrigade({ ...newBrigade, members: e.target.value })}
                                    min="1"
                                    placeholder="3"
                                />
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-xl)' }}>
                                <button
                                    type="button"
                                    className="btn btn-secondary w-full"
                                    onClick={() => setShowAddModal(false)}
                                    disabled={submitting}
                                >
                                    {t('brigades.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary w-full"
                                    disabled={submitting}
                                >
                                    {submitting ? t('brigades.adding') : t('brigades.add')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirmation Modal */}
            <ConfirmationModal
                isOpen={brigadeToDelete !== null}
                onClose={() => setBrigadeToDelete(null)}
                onConfirm={handleDeleteConfirm}
                title={t('brigades.delete_brigade')}
                message={t('brigades.delete_brigade_confirm')}
            />
        </div>
    );
}
