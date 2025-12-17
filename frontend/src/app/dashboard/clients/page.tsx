'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { Client } from '@/types';
import PaymentProgress from '@/components/PaymentProgress';
import AlertCard from '@/components/AlertCard';
import { useLanguage } from '@/context/LanguageContext';

export default function ClientsPage() {
    const { t, tStatus } = useLanguage();
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Form State
    const [newClient, setNewClient] = useState({
        name: '',
        address: '',
        phoneNumber: '',
        installationDate: '',
        systemSize: '',
        totalProjectValue: '',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchClients();
    }, []);

    const fetchClients = async () => {
        try {
            const data = await api.getAllClients();
            setClients(data);
        } catch (err: any) {
            setError(err.response?.data?.error || t('clients.failed_to_create'));
        } finally {
            setLoading(false);
        }
    };

    const handleAddClient = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.createClient({
                ...newClient,
                systemSize: newClient.systemSize ? Number(newClient.systemSize) : undefined,
                totalProjectValue: Number(newClient.totalProjectValue),
                contractSigned: false,
                status: 'NEW'
            });
            setShowAddModal(false);
            setNewClient({ name: '', address: '', phoneNumber: '', installationDate: '', systemSize: '', totalProjectValue: '' });
            fetchClients();
        } catch (err: any) {
            alert(err.response?.data?.error || 'Failed to create client');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteClient = async (id: string) => {
        if (!confirm(t('clients.delete_client_confirm'))) return;
        try {
            await api.deleteClient(id);
            fetchClients();
        } catch (err: any) {
            alert(err.response?.data?.error || t('clients.failed_to_delete'));
        }
    };

    const filteredClients = clients.filter(client =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.phoneNumber.includes(searchTerm)
    );

    const getStatusBadge = (status: string) => {
        const badges = {
            NEW: <span className="badge badge-primary">{tStatus('NEW')}</span>,
            IN_PROGRESS: <span className="badge badge-warning">{tStatus('IN_PROGRESS')}</span>,
            COMPLETED: <span className="badge badge-success">{tStatus('COMPLETED')}</span>,
        };
        return badges[status as keyof typeof badges] || null;
    };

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
                    <h1 style={{ fontSize: '2.5rem', marginBottom: 'var(--spacing-sm)' }}>{t('clients.title')}</h1>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.1rem' }}>
                        {t('clients.subtitle')}
                    </p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                    + {t('clients.add_client')}
                </button>
            </div>

            {error && (
                <AlertCard type="error" title={t('common.error')} message={error} />
            )}

            {/* Search Bar */}
            <div style={{ marginBottom: 'var(--spacing-xl)' }}>
                <input
                    type="text"
                    className="input"
                    placeholder={t('clients.search_placeholder')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {/* Clients Grid */}
            <div className="grid grid-cols-1" style={{ gap: 'var(--spacing-lg)' }}>
                {filteredClients.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: 'var(--spacing-2xl)' }}>
                        <p style={{ fontSize: '3rem', marginBottom: 'var(--spacing-md)' }}>👥</p>
                        <h3>{t('clients.no_clients_found')}</h3>
                        <p style={{ color: 'var(--color-text-secondary)' }}>
                            {searchTerm ? t('clients.try_different_search') : t('clients.add_first_client')}
                        </p>
                    </div>
                ) : (
                    filteredClients.map((client) => (
                        <div key={client.id} className="card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--spacing-lg)' }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-sm)' }}>
                                        <h3 style={{ margin: 0 }}>{client.name}</h3>
                                        {getStatusBadge(client.status)}
                                        {client.contractSigned && (
                                            <span className="badge badge-success">{t('clients.contract_signed')}</span>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', gap: 'var(--spacing-xl)', color: 'var(--color-text-secondary)', fontSize: '0.95rem' }}>
                                        <span>📍 {client.address}</span>
                                        <span>📞 {client.phoneNumber}</span>
                                        {client.systemSize && (
                                            <span>⚡ {client.systemSize} kW</span>
                                        )}
                                        {client.installationDate && (
                                            <span>📅 {new Date(client.installationDate).toLocaleDateString()}</span>
                                        )}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                                    <Link href={`/dashboard/clients/${client.id}`} className="btn btn-secondary btn-sm">
                                        {t('clients.view_details')}
                                    </Link>
                                    <button
                                        className="btn btn-error btn-sm"
                                        onClick={() => handleDeleteClient(client.id)}
                                        style={{ backgroundColor: '#fee2e2', color: '#ef4444', border: 'none', padding: '0.5rem', borderRadius: '0.375rem', cursor: 'pointer' }}
                                        title={t('common.delete')}
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>

                            {/* Payment Progress */}
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-sm)' }}>
                                    <span style={{ fontWeight: '600' }}>{t('clients.payment_progress')}</span>
                                    <span style={{ color: 'var(--color-text-secondary)' }}>
                                        ${client.totalPaid?.toLocaleString() || 0} / ${Number(client.totalProjectValue).toLocaleString()}
                                    </span>
                                </div>
                                <PaymentProgress
                                    totalValue={Number(client.totalProjectValue)}
                                    paidAmount={client.totalPaid || 0}
                                    showDetails={false}
                                />
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Add Client Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: 'var(--spacing-xl)' }}>{t('clients.add_new_client')}</h2>

                        <form onSubmit={handleAddClient}>
                            <div className="input-group">
                                <label className="label">{t('clients.client_name')}</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={newClient.name}
                                    onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                                    required
                                    placeholder="John Doe"
                                />
                            </div>

                            <div className="input-group">
                                <label className="label">{t('clients.address')}</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={newClient.address}
                                    onChange={(e) => setNewClient({ ...newClient, address: e.target.value })}
                                    required
                                    placeholder="123 Solar Street"
                                />
                            </div>

                            <div className="input-group">
                                <label className="label">{t('clients.phone_number')}</label>
                                <input
                                    type="tel"
                                    className="input"
                                    value={newClient.phoneNumber}
                                    onChange={(e) => setNewClient({ ...newClient, phoneNumber: e.target.value })}
                                    required
                                    placeholder="+998 90 123 45 67"
                                />
                            </div>

                            <div className="grid grid-cols-2" style={{ gap: 'var(--spacing-md)' }}>
                                <div className="input-group">
                                    <label className="label">{t('clients.installation_date')}</label>
                                    <input
                                        type="date"
                                        className="input"
                                        value={newClient.installationDate}
                                        onChange={(e) => setNewClient({ ...newClient, installationDate: e.target.value })}
                                    />
                                </div>

                                <div className="input-group">
                                    <label className="label">{t('clients.system_size')}</label>
                                    <input
                                        type="number"
                                        className="input"
                                        value={newClient.systemSize}
                                        onChange={(e) => setNewClient({ ...newClient, systemSize: e.target.value })}
                                        step="0.1"
                                        min="0"
                                        placeholder="5.5"
                                    />
                                </div>
                            </div>

                            <div className="input-group">
                                <label className="label">{t('clients.total_project_value')}</label>
                                <input
                                    type="number"
                                    className="input"
                                    value={newClient.totalProjectValue}
                                    onChange={(e) => setNewClient({ ...newClient, totalProjectValue: e.target.value })}
                                    required
                                    min="0"
                                    placeholder="5000"
                                />
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-xl)' }}>
                                <button
                                    type="button"
                                    className="btn btn-secondary w-full"
                                    onClick={() => setShowAddModal(false)}
                                    disabled={submitting}
                                >
                                    {t('clients.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary w-full"
                                    disabled={submitting}
                                >
                                    {submitting ? t('clients.adding') : t('clients.add')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
