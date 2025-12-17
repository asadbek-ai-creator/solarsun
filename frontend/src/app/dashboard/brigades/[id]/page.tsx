'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Brigade, Client } from '@/types';
import styles from './brigade-detail.module.css';
import AssignJobModal from './AssignJobModal';
import ReportUsageModal from './ReportUsageModal';

interface BrigadeDetailPageProps {
    params: {
        id: string;
    };
}

export default function BrigadeDetailPage({ params }: BrigadeDetailPageProps) {
    const router = useRouter();
    const [brigade, setBrigade] = useState<Brigade | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
    const [selectedMaterial, setSelectedMaterial] = useState<any>(null);

    useEffect(() => {
        fetchBrigadeData();
    }, [params.id]);

    const fetchBrigadeData = async () => {
        try {
            const data = await api.getBrigadeById(params.id);
            setBrigade(data);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to load brigade details');
        } finally {
            setLoading(false);
        }
    };

    const handleCompleteJob = async () => {
        if (!brigade?.currentClient) {
            alert('No active client assignment found');
            return;
        }

        if (!confirm('Are you sure you want to complete this job and release the brigade?')) return;

        try {
            await api.releaseBrigade(params.id);
            await fetchBrigadeData();
            alert('✅ Job completed and brigade released successfully!');
        } catch (err: any) {
            alert(`❌ Failed to complete job: ${err.response?.data?.error || err.message}`);
        }
    };

    const handleEdit = () => {
        router.push(`/dashboard/brigades/edit/${params.id}`);
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this brigade? This action cannot be undone.')) return;

        try {
            await api.deleteBrigade(params.id);
            alert('✅ Brigade deleted successfully');
            router.push('/dashboard/brigades');
        } catch (err: any) {
            alert(`❌ Failed to delete brigade: ${err.response?.data?.error || err.message}`);
        }
    };

    const handleOpenAssignModal = () => {
        setIsAssignModalOpen(true);
    };

    const handleCloseAssignModal = () => {
        setIsAssignModalOpen(false);
    };

    const handleAssignSuccess = () => {
        fetchBrigadeData(); // Refresh brigade data
    };

    const handleReportUsage = (material: any) => {
        setSelectedMaterial(material);
        setIsUsageModalOpen(true);
    };

    const handleCloseUsageModal = () => {
        setIsUsageModalOpen(false);
        setSelectedMaterial(null);
    };

    const handleUsageSuccess = () => {
        fetchBrigadeData(); // Refresh brigade data
    };

    const getRelativeTime = (dateString: string | Date) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return '1 day ago';
        return `${diffDays} days ago`;
    };

    if (loading) {
        return (
            <div className={styles.container}>
                <div className={styles.loading}>Loading brigade details...</div>
            </div>
        );
    }

    if (error || !brigade) {
        return (
            <div className={styles.container}>
                <div className={styles.error}>{error || 'Brigade not found'}</div>
                <button className="btn btn-secondary" onClick={() => router.push('/dashboard/brigades')}>
                    ← Back to Brigades
                </button>
            </div>
        );
    }

    const isBusy = brigade.status === 'BUSY';
    const activeAssignment = brigade.assignments?.find(a => !a.endDate);
    const completedAssignments = brigade.assignments?.filter(a => a.endDate) || [];

    return (
        <div className={styles.container}>
            {/* Back Button */}
            <button
                className={styles.backButton}
                onClick={() => router.push('/dashboard/brigades')}
            >
                ← Back to Brigades
            </button>

            {/* 1. Header/Profile Section */}
            <div className={styles.header}>
                <div className={styles.headerInfo}>
                    <h1 className={styles.brigadeName}>{brigade.name}</h1>

                    {brigade.leaderName && (
                        <p className={styles.infoItem}>
                            <span className={styles.icon}>👤</span>
                            <strong>Brigadier:</strong> {brigade.leaderName}
                        </p>
                    )}

                    <p className={styles.infoItem}>
                        <span className={styles.icon}>📊</span>
                        <strong>Status:</strong>
                        <span className={`${styles.statusBadge} ${isBusy ? styles.statusBusy : styles.statusFree}`}>
                            {isBusy ? '⚡ BUSY' : '✓ FREE'}
                        </span>
                    </p>

                    {brigade.phoneNumber && (
                        <p className={styles.infoItem}>
                            <span className={styles.icon}>📞</span>
                            <strong>Contact:</strong>
                            <a href={`tel:${brigade.phoneNumber}`} className={styles.phoneLink}>
                                {brigade.phoneNumber}
                            </a>
                        </p>
                    )}

                    {brigade.positions && (
                        <p className={styles.infoItem}>
                            <span className={styles.icon}>💼</span>
                            <strong>Composition:</strong> {brigade.positions}
                        </p>
                    )}

                    <p className={styles.infoItem}>
                        <span className={styles.icon}>👥</span>
                        <strong>Members:</strong> {brigade.members}
                    </p>
                </div>

                <div className={styles.headerActions}>
                    <button className={`${styles.btn} ${styles.btnEdit}`} onClick={handleEdit}>
                        ✏️ Edit
                    </button>
                    <button className={`${styles.btn} ${styles.btnDelete}`} onClick={handleDelete}>
                        🗑️ Delete
                    </button>
                </div>
            </div>

            {/* 2. Two-Column Layout: Material Inventory (2/3) + Client Info/Assign Job (1/3) */}
            <div className={styles.bottomGrid}>
                {/* Left Column: Material Inventory */}
                <div className={styles.inventoryColumn}>
                    {(brigade as any).materialLiability && (brigade as any).materialLiability.length > 0 ? (
                        <div className={styles.inventorySection}>
                            <h2 className={styles.sectionTitle}>🔹 Material Liability (On-Hand Inventory)</h2>

                            <table className={styles.inventoryTable}>
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Quantity</th>
                                        <th>Unit</th>
                                        <th>Issued Date</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(brigade as any).materialLiability.map((material: any) => (
                                        <tr key={material.itemId}>
                                            <td>
                                                <div className={styles.itemName}>{material.itemName}</div>
                                            </td>
                                            <td className={styles.itemQuantity}>{material.quantity}</td>
                                            <td>{material.unit}</td>
                                            <td>{new Date(material.issuedDate).toLocaleDateString()}</td>
                                            <td>
                                                <div className={styles.actionButtons}>
                                                    <button
                                                        className={styles.btnReturn}
                                                        onClick={() => alert(`Return ${material.itemName} - Feature coming soon!`)}
                                                        title="Return to warehouse"
                                                    >
                                                        ↩️ Return
                                                    </button>
                                                    <button
                                                        className={styles.btnReportUsage}
                                                        onClick={() => handleReportUsage(material)}
                                                        title="Report material usage"
                                                    >
                                                        📦 Report Usage
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className={styles.inventorySection}>
                            <h2 className={styles.sectionTitle}>🔹 Material Liability (On-Hand Inventory)</h2>
                            <p style={{ color: '#6b7280', textAlign: 'center', padding: '2rem' }}>
                                No materials currently issued to this brigade
                            </p>
                        </div>
                    )}
                </div>

                {/* Right Column: Client Info or Assign Job */}
                <div className={styles.sidebarColumn}>
                    {/* Option A: BUSY Brigade - Active Client Card */}
                    {isBusy && brigade.currentClient && (
                        <div className={styles.activeAssignment}>
                            <h2 className={styles.sectionTitle}>🔥 Active Object</h2>

                            <div className={styles.assignmentCard}>
                                <div className={styles.assignmentInfo}>
                                    <p className={styles.assignmentItem}>
                                        <strong>Client:</strong>
                                        <a
                                            href={`/dashboard/clients/${brigade.currentClient.id}`}
                                            className={styles.clientLink}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                router.push(`/dashboard/clients/${brigade.currentClient!.id}`);
                                            }}
                                        >
                                            {brigade.currentClient.name}
                                        </a>
                                    </p>

                                    <p className={styles.assignmentItem}>
                                        <strong>📌 Address:</strong>
                                        <a
                                            href={`https://maps.google.com/?q=${encodeURIComponent(brigade.currentClient.address)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={styles.mapsLink}
                                        >
                                            {brigade.currentClient.address} 🗺️
                                        </a>
                                    </p>

                                    <p className={styles.assignmentItem}>
                                        <strong>Phone:</strong>
                                        <a href={`tel:${brigade.currentClient.phoneNumber}`} className={styles.phoneLink}>
                                            {brigade.currentClient.phoneNumber}
                                        </a>
                                    </p>
                                </div>

                                <button
                                    className={`${styles.btn} ${styles.btnComplete}`}
                                    onClick={handleCompleteJob}
                                >
                                    ✅ Complete Job
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Option B: FREE Brigade - Assign Job Card */}
                    {!isBusy && (
                        <div className={styles.freeCard}>
                            <h2>✓ Brigade is Free</h2>
                            <p>This team is available for assignment</p>
                            <button
                                className={styles.btnAssign}
                                onClick={handleOpenAssignModal}
                            >
                                📋 Assign Job
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Assign Job Modal */}
            {brigade && (
                <AssignJobModal
                    isOpen={isAssignModalOpen}
                    brigadeId={params.id}
                    brigadeName={brigade.name}
                    onClose={handleCloseAssignModal}
                    onSuccess={handleAssignSuccess}
                />
            )}

            {/* Report Usage Modal */}
            {selectedMaterial && brigade?.currentClient && (
                <ReportUsageModal
                    isOpen={isUsageModalOpen}
                    brigadeId={params.id}
                    clientId={brigade.currentClient.id}
                    itemId={selectedMaterial.itemId}
                    itemName={selectedMaterial.itemName}
                    availableQuantity={selectedMaterial.quantity}
                    unit={selectedMaterial.unit}
                    onClose={handleCloseUsageModal}
                    onSuccess={handleUsageSuccess}
                />
            )}

            {/* 4. Assignment History Section */}
            {completedAssignments.length > 0 && (
                <div className={styles.historySection}>
                    <h2 className={styles.sectionTitle}>📋 Assignment History</h2>

                    <table className={styles.historyTable}>
                        <thead>
                            <tr>
                                <th>Client</th>
                                <th>Started</th>
                                <th>Finished</th>
                                <th>Duration</th>
                                <th>Result</th>
                            </tr>
                        </thead>
                        <tbody>
                            {completedAssignments.map((assignment) => {
                                const start = new Date(assignment.startDate);
                                const end = assignment.endDate ? new Date(assignment.endDate) : new Date();
                                const durationDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

                                return (
                                    <tr key={assignment.id}>
                                        <td>{assignment.client?.name || 'Unknown'}</td>
                                        <td>{start.toLocaleDateString()}</td>
                                        <td>{assignment.endDate ? end.toLocaleDateString() : '-'}</td>
                                        <td>{durationDays} days</td>
                                        <td className={styles.statusCompleted}>✅ Completed</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Empty State for Free Brigade */}
            {!isBusy && completedAssignments.length === 0 && (
                <div className={styles.emptyState}>
                    <p className={styles.emptyIcon}>📭</p>
                    <h3>No assignments yet</h3>
                    <p>This brigade is currently free and has no assignment history.</p>
                </div>
            )}
        </div>
    );
}
