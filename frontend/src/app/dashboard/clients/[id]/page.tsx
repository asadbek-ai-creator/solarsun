'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Client, Brigade } from '@/types';
import styles from './client-detail.module.css';
import AcceptPaymentModal from './AcceptPaymentModal';

interface ClientDetailPageProps {
    params: {
        id: string;
    };
}

export default function ClientDetailPage({ params }: ClientDetailPageProps) {
    const router = useRouter();
    const [client, setClient] = useState<Client | null>(null);
    const [assignedBrigade, setAssignedBrigade] = useState<Brigade | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

    useEffect(() => {
        fetchClientData();
    }, [params.id]);

    const fetchClientData = async () => {
        try {
            setLoading(true);
            const data = await api.getClientById(params.id);
            setClient(data);

            // Fetch assigned brigade if exists
            if (data.assignedBrigadeId) {
                try {
                    const brigadeData = await api.getBrigadeById(data.assignedBrigadeId);
                    setAssignedBrigade(brigadeData);
                } catch (err) {
                    console.error('Failed to fetch brigade:', err);
                }
            }

            setError('');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to load client details');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenPaymentModal = () => {
        setIsPaymentModalOpen(true);
    };

    const handleClosePaymentModal = () => {
        setIsPaymentModalOpen(false);
    };

    const handlePaymentSuccess = () => {
        fetchClientData(); // Refresh client data
    };

    const formatCurrency = (amount: number | string) => {
        const num = typeof amount === 'string' ? parseFloat(amount) : amount;
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0
        }).format(num);
    };

    const formatDate = (dateString: Date | string | null | undefined) => {
        if (!dateString) return 'Not set';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'NEW': return 'var(--color-info)';
            case 'IN_PROGRESS': return 'var(--color-warning)';
            case 'COMPLETED': return 'var(--color-success)';
            default: return 'var(--color-text-light)';
        }
    };

    if (loading) {
        return <div className={styles.loading}>Loading client details...</div>;
    }

    if (error || !client) {
        return <div className={styles.error}>{error || 'Client not found'}</div>;
    }

    const totalValue = typeof client.totalProjectValue === 'string'
        ? parseFloat(client.totalProjectValue)
        : client.totalProjectValue;
    const totalPaid = client.totalPaid || 0;
    const remaining = client.remainingAmount || (totalValue - totalPaid);

    return (
        <div className={styles.container}>
            <button onClick={() => router.push('/dashboard/clients')} className={styles.backButton}>
                ← Back to Clients
            </button>

            {/* Header */}
            <div className={styles.header}>
                <div>
                    <h1 className={styles.clientName}>{client.name}</h1>
                    <div className={styles.headerMeta}>
                        <span className={styles.statusBadge} style={{ background: getStatusColor(client.status) }}>
                            {client.status.replace('_', ' ')}
                        </span>
                        {client.contractSigned && (
                            <span className={styles.contractBadge}>✓ Contract Signed</span>
                        )}
                    </div>
                </div>
                <div className={styles.headerActions}>
                    <button className={styles.btnEdit} onClick={() => alert('Edit functionality coming soon!')}>
                        ✏️ Edit
                    </button>
                </div>
            </div>

            {/* Two Column Layout */}
            <div className={styles.contentGrid}>
                {/* Left Column */}
                <div className={styles.leftColumn}>
                    {/* 1. Financial Hub - MOST IMPORTANT */}
                    <div className={styles.section + ' ' + styles.financialHub}>
                        <h2 className={styles.sectionTitle}>💰 Financial Hub</h2>

                        {/* Payment Statistics */}
                        <div className={styles.paymentStats}>
                            <div className={styles.statCard + ' ' + styles.statTotal}>
                                <div className={styles.statLabel}>Total Project Value</div>
                                <div className={styles.statValue}>{formatCurrency(totalValue)}</div>
                            </div>
                            <div className={styles.statCard + ' ' + styles.statPaid}>
                                <div className={styles.statLabel}>Paid</div>
                                <div className={styles.statValue}>{formatCurrency(totalPaid)}</div>
                            </div>
                            <div className={styles.statCard + ' ' + styles.statDebt}>
                                <div className={styles.statLabel}>Remaining</div>
                                <div className={styles.statValue}>{formatCurrency(remaining)}</div>
                            </div>
                        </div>

                        {/* Payment Progress Bar */}
                        <div className={styles.progressBar}>
                            <div
                                className={styles.progressFill}
                                style={{ width: `${client.paymentProgress || 0}%` }}
                            />
                        </div>
                        <div className={styles.progressText}>
                            {client.paymentProgress || 0}% Paid
                        </div>

                        {/* Payment History */}
                        <div className={styles.paymentHistory}>
                            <h3 className={styles.subsectionTitle}>Payment History</h3>

                            {client.payments && client.payments.length > 0 ? (
                                <table className={styles.paymentTable}>
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Amount</th>
                                            <th>Description</th>
                                            <th>Receipt</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {client.payments.map((payment) => (
                                            <tr key={payment.id}>
                                                <td>{formatDate(payment.paymentDate)}</td>
                                                <td className={styles.amountCell}>{formatCurrency(payment.amount)}</td>
                                                <td>{payment.notes || '-'}</td>
                                                <td>
                                                    {payment.receiptUrl ? (
                                                        <a
                                                            href={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000'}${payment.receiptUrl}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className={styles.viewReceiptBtn}
                                                        >
                                                            📄 View
                                                        </a>
                                                    ) : (
                                                        <span className={styles.noReceipt}>-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className={styles.noPayments}>No payment history yet</p>
                            )}

                            {/* Accept Payment Button */}
                            <button
                                className={styles.btnAcceptPayment}
                                onClick={handleOpenPaymentModal}
                            >
                                💳 Accept Payment
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className={styles.rightColumn}>
                    {/* 2. Project Specs */}
                    <div className={styles.section}>
                        <h2 className={styles.sectionTitle}>☀️ Project Specs</h2>

                        <div className={styles.specsList}>
                            <div className={styles.specItem}>
                                <div className={styles.specLabel}>System Power</div>
                                <div className={styles.specValue}>
                                    {client.systemSize ? `${client.systemSize} kW` : 'Not specified'}
                                </div>
                            </div>

                            <div className={styles.specItem}>
                                <div className={styles.specLabel}>Location</div>
                                <div className={styles.specValue}>
                                    <a
                                        href={`https://maps.google.com/?q=${encodeURIComponent(client.address)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.mapLink}
                                    >
                                        📍 {client.address}
                                    </a>
                                </div>
                            </div>

                            <div className={styles.specItem}>
                                <div className={styles.specLabel}>Installation Deadline</div>
                                <div className={styles.specValue}>
                                    {formatDate(client.installationDate)}
                                </div>
                            </div>

                            <div className={styles.specItem}>
                                <div className={styles.specLabel}>Status</div>
                                <div className={styles.specValue}>
                                    <span
                                        className={styles.statusPill}
                                        style={{ background: getStatusColor(client.status) }}
                                    >
                                        {client.status.replace('_', ' ')}
                                    </span>
                                </div>
                            </div>

                            <div className={styles.specItem}>
                                <div className={styles.specLabel}>Phone</div>
                                <div className={styles.specValue}>
                                    <a href={`tel:${client.phoneNumber}`} className={styles.phoneLink}>
                                        📞 {client.phoneNumber}
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 3. Assigned Brigade */}
                    <div className={styles.section}>
                        <h2 className={styles.sectionTitle}>👷 Assigned Brigade</h2>

                        {assignedBrigade ? (
                            <div className={styles.brigadeCard}>
                                <div className={styles.brigadeInfo}>
                                    <div className={styles.brigadeName}>{assignedBrigade.name}</div>
                                    <div className={styles.brigadeLeader}>
                                        Leader: {assignedBrigade.leaderName}
                                    </div>
                                    <div className={styles.brigadePhone}>
                                        <a href={`tel:${assignedBrigade.phoneNumber}`}>
                                            📞 {assignedBrigade.phoneNumber}
                                        </a>
                                    </div>
                                </div>
                                <button
                                    className={styles.btnViewBrigade}
                                    onClick={() => router.push(`/dashboard/brigades/${assignedBrigade.id}`)}
                                >
                                    View Brigade →
                                </button>
                            </div>
                        ) : (
                            <div className={styles.noBrigade}>
                                <p>No brigade assigned yet</p>
                                <button
                                    className={styles.btnAssignBrigade}
                                    onClick={() => alert('Brigade assignment modal coming soon!')}
                                >
                                    Assign Brigade
                                </button>
                            </div>
                        )}
                    </div>

                    {/* 4. Documents & Notes */}
                    <div className={styles.section}>
                        <h2 className={styles.sectionTitle}>📄 Documents & Notes</h2>

                        <div className={styles.documentsList}>
                            <div className={styles.docItem}>
                                <div className={styles.docLabel}>Contract Number</div>
                                <div className={styles.docValue}>
                                    {client.id.substring(0, 8).toUpperCase()}
                                </div>
                            </div>

                            <div className={styles.docItem}>
                                <div className={styles.docLabel}>Created Date</div>
                                <div className={styles.docValue}>
                                    {formatDate(client.createdAt)}
                                </div>
                            </div>

                            <div className={styles.docItem}>
                                <div className={styles.docLabel}>Additional Notes</div>
                                <div className={styles.docValue}>
                                    <textarea
                                        className={styles.notesTextarea}
                                        placeholder="Add notes about this project (e.g., 'Sloping roof, crane needed')"
                                        rows={4}
                                        defaultValue=""
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Accept Payment Modal */}
            {client && (
                <AcceptPaymentModal
                    isOpen={isPaymentModalOpen}
                    clientId={params.id}
                    clientName={client.name}
                    remainingAmount={remaining}
                    onClose={handleClosePaymentModal}
                    onSuccess={handlePaymentSuccess}
                />
            )}
        </div>
    );
}
