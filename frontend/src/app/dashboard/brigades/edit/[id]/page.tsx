'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Brigade } from '@/types';
import AlertCard from '@/components/AlertCard';

interface PageProps {
    params: {
        id: string;
    };
}

export default function EditBrigadePage({ params }: PageProps) {
    const router = useRouter();
    const [brigade, setBrigade] = useState<Brigade | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        leaderName: '',
        phoneNumber: '',
        positions: '',
        members: '',
    });

    useEffect(() => {
        fetchBrigade();
    }, [params.id]);

    const fetchBrigade = async () => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/brigades/${params.id}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch brigade');
            }

            const data = await response.json();
            setBrigade(data);

            // Pre-fill form with existing data
            setFormData({
                name: data.name || '',
                leaderName: data.leaderName || '',
                phoneNumber: data.phoneNumber || '',
                positions: data.positions || '',
                members: data.members?.toString() || '1',
            });
        } catch (err: any) {
            setError(err.message || 'Failed to load brigade');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/brigades/${params.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    name: formData.name,
                    leaderName: formData.leaderName || undefined,
                    phoneNumber: formData.phoneNumber || undefined,
                    positions: formData.positions || undefined,
                    members: formData.members ? Number(formData.members) : 1,
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to update brigade');
            }

            router.push('/dashboard/brigades');
            router.refresh();
        } catch (err: any) {
            setError(err.message || 'Failed to update brigade');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    if (!brigade) {
        return (
            <div className="fade-in">
                <AlertCard type="error" title="Error" message="Brigade not found" />
                <button
                    className="btn btn-secondary"
                    onClick={() => router.push('/dashboard/brigades')}
                    style={{ marginTop: 'var(--spacing-lg)' }}
                >
                    ← Back to Brigades
                </button>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <button
                    className="btn btn-secondary"
                    onClick={() => router.push('/dashboard/brigades')}
                    style={{ marginBottom: 'var(--spacing-md)' }}
                >
                    ← Back to Brigades
                </button>
                <h1 style={{ fontSize: '2.5rem', marginBottom: 'var(--spacing-sm)' }}>Edit Brigade</h1>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.1rem' }}>
                    Update brigade information
                </p>
            </div>

            {error && (
                <AlertCard type="error" title="Error" message={error} />
            )}

            <div className="card" style={{ maxWidth: '600px' }}>
                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label className="label">Brigade Name *</label>
                        <input
                            type="text"
                            className="input"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                            placeholder="Team Alpha"
                        />
                    </div>

                    <div className="input-group">
                        <label className="label">Leader Name (Optional)</label>
                        <input
                            type="text"
                            className="input"
                            value={formData.leaderName}
                            onChange={(e) => setFormData({ ...formData, leaderName: e.target.value })}
                            placeholder="John Smith"
                        />
                    </div>

                    <div className="input-group">
                        <label className="label">Phone Number (Optional)</label>
                        <input
                            type="tel"
                            className="input"
                            value={formData.phoneNumber}
                            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                            placeholder="+998 90 123 45 67"
                        />
                    </div>

                    <div className="input-group">
                        <label className="label">Positions (Optional)</label>
                        <input
                            type="text"
                            className="input"
                            value={formData.positions}
                            onChange={(e) => setFormData({ ...formData, positions: e.target.value })}
                            placeholder="2 Electricians, 1 Helper"
                        />
                    </div>

                    <div className="input-group">
                        <label className="label">Number of Members *</label>
                        <input
                            type="number"
                            className="input"
                            value={formData.members}
                            onChange={(e) => setFormData({ ...formData, members: e.target.value })}
                            min="1"
                            required
                            placeholder="3"
                        />
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-xl)' }}>
                        <button
                            type="button"
                            className="btn btn-secondary w-full"
                            onClick={() => router.push('/dashboard/brigades')}
                            disabled={submitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary w-full"
                            disabled={submitting}
                        >
                            {submitting ? 'Updating...' : 'Update Brigade'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
