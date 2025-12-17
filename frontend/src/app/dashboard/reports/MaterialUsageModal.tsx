'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import styles from './MaterialUsageModal.module.css';

interface MaterialUsageModalProps {
    isOpen: boolean;
    onClose: () => void;
    assignmentId: string;
    clientName: string;
}

interface Transaction {
    id: string;
    type: string;
    quantity: number;
    notes: string | null;
    createdAt: string;
    usageDate: string | null;
    inventoryItem: {
        name: string;
        unit: string;
    };
}

interface MaterialTotal {
    itemId: string;
    itemName: string;
    unit: string;
    usedQuantity: number;
    returnedQuantity: number;
    netUsed: number;
}

export default function MaterialUsageModal({
    isOpen,
    onClose,
    assignmentId,
    clientName
}: MaterialUsageModalProps) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [totals, setTotals] = useState<MaterialTotal[]>([]);

    useEffect(() => {
        if (isOpen && assignmentId) {
            fetchMaterialUsage();
        }
    }, [isOpen, assignmentId]);

    const fetchMaterialUsage = async () => {
        try {
            setLoading(true);
            setError('');
            const data = await api.getAssignmentMaterialUsage(assignmentId);
            setTransactions(data.transactions);
            setTotals(data.totals);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to load material usage');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const getTransactionTypeBadge = (type: string) => {
        if (type === 'USED') {
            return <span className={styles.usedBadge}>Installed</span>;
        } else if (type === 'IN') {
            return <span className={styles.returnBadge}>Returned</span>;
        }
        return null;
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.header}>
                    <button
                        onClick={onClose}
                        className={styles.closeButton}
                        type="button"
                    >
                        ×
                    </button>
                    <h2 className={styles.title}>
                        <span className={styles.titleIcon}>📦</span>
                        Material Usage Report
                    </h2>
                    <p className={styles.subtitle}>{clientName}</p>
                </div>

                <div className={styles.content}>
                    {loading ? (
                        <div className={styles.loadingContainer}>
                            <div className="spinner"></div>
                            <p>Loading material usage...</p>
                        </div>
                    ) : error ? (
                        <div className={styles.error}>{error}</div>
                    ) : transactions.length === 0 ? (
                        <div className={styles.emptyState}>
                            <p style={{ fontSize: '2rem', marginBottom: '1rem' }}>📭</p>
                            <h3>No material usage recorded</h3>
                            <p style={{ color: 'var(--color-text-secondary)' }}>
                                No materials have been installed or returned for this assignment yet.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Transactions Table */}
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>Transaction History</h3>
                                <div className={styles.tableContainer}>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr>
                                                <th>Date</th>
                                                <th>Product</th>
                                                <th>Type</th>
                                                <th>Quantity</th>
                                                <th>Notes</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {transactions.map((transaction) => (
                                                <tr key={transaction.id}>
                                                    <td>
                                                        {formatDate(transaction.usageDate || transaction.createdAt)}
                                                    </td>
                                                    <td className={styles.productName}>
                                                        {transaction.inventoryItem.name}
                                                    </td>
                                                    <td>
                                                        {getTransactionTypeBadge(transaction.type)}
                                                    </td>
                                                    <td className={styles.quantity}>
                                                        {transaction.quantity} {transaction.inventoryItem.unit}
                                                    </td>
                                                    <td className={styles.notes}>
                                                        {transaction.notes || '-'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Totals Section */}
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>Summary</h3>
                                <div className={styles.totalsContainer}>
                                    {totals.map((total) => (
                                        <div key={total.itemId} className={styles.totalCard}>
                                            <div className={styles.totalHeader}>
                                                <span className={styles.totalItemName}>{total.itemName}</span>
                                            </div>
                                            <div className={styles.totalDetails}>
                                                <div className={styles.totalRow}>
                                                    <span className={styles.totalLabel}>Installed:</span>
                                                    <span className={styles.totalValue}>
                                                        {total.usedQuantity} {total.unit}
                                                    </span>
                                                </div>
                                                {total.returnedQuantity > 0 && (
                                                    <div className={styles.totalRow}>
                                                        <span className={styles.totalLabel}>Returned:</span>
                                                        <span className={styles.totalValue}>
                                                            {total.returnedQuantity} {total.unit}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className={`${styles.totalRow} ${styles.netTotal}`}>
                                                    <span className={styles.totalLabel}>Net Used:</span>
                                                    <span className={styles.totalValue}>
                                                        {total.netUsed} {total.unit}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className={styles.actions}>
                    <button
                        onClick={onClose}
                        className={styles.closeActionButton}
                        type="button"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
