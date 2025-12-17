'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';
import type { Assignment } from '@/types';
import AlertCard from '@/components/AlertCard';
import MaterialUsageModal from './MaterialUsageModal';
import styles from './reports.module.css';

export default function ReportsPage() {
    const { t, tStatus } = useLanguage();
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
    const [showMaterialModal, setShowMaterialModal] = useState(false);

    useEffect(() => {
        fetchAssignments();
    }, []);

    const fetchAssignments = async () => {
        try {
            const data = await api.getAllAssignments();
            setAssignments(data);
        } catch (err: any) {
            setError(err.response?.data?.error || t('reports.failed_to_load'));
        } finally {
            setLoading(false);
        }
    };

    const handleRowClick = (assignment: Assignment) => {
        setSelectedAssignment(assignment);
        setShowMaterialModal(true);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <div className={styles.loadingContainer}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>{t('reports.title')}</h1>
                <p className={styles.subtitle}>
                    {t('reports.subtitle')}
                </p>
            </div>

            {error && (
                <AlertCard type="error" title="Error" message={error} />
            )}

            {/* Assignments Table */}
            <div className={styles.tableCard}>
                {assignments.length === 0 ? (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>📊</div>
                        <h3 className={styles.emptyTitle}>{t('reports.no_assignments')}</h3>
                        <p className={styles.emptyText}>
                            {t('reports.assignments_appear')}
                        </p>
                    </div>
                ) : (
                    <div className={styles.tableWrapper}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>{t('reports.client_name')}</th>
                                    <th>{t('reports.brigade')}</th>
                                    <th>{t('reports.location')}</th>
                                    <th>{t('reports.start_date')}</th>
                                    <th>{t('reports.end_date')}</th>
                                    <th>{t('reports.status')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {assignments.map((assignment) => (
                                    <tr
                                        key={assignment.id}
                                        onClick={() => handleRowClick(assignment)}
                                    >
                                        <td className={styles.clientName}>
                                            {assignment.client?.name || 'N/A'}
                                        </td>
                                        <td className={styles.brigadeName}>
                                            {assignment.brigade?.name || 'N/A'}
                                        </td>
                                        <td className={styles.location}>
                                            {assignment.location || 'N/A'}
                                        </td>
                                        <td className={styles.date}>
                                            {formatDate(assignment.startDate as string)}
                                        </td>
                                        <td className={styles.date}>
                                            {assignment.endDate ? formatDate(assignment.endDate as string) : '-'}
                                        </td>
                                        <td className={styles.statusCell}>
                                            <span className={`${styles.statusBadge} ${assignment.endDate ? styles.statusCompleted : styles.statusInProgress}`}>
                                                {assignment.endDate ? t('reports.completed') : t('reports.in_progress')}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Material Usage Modal */}
            {showMaterialModal && selectedAssignment && (
                <MaterialUsageModal
                    isOpen={showMaterialModal}
                    onClose={() => {
                        setShowMaterialModal(false);
                        setSelectedAssignment(null);
                    }}
                    assignmentId={selectedAssignment.id}
                    clientName={selectedAssignment.client?.name || 'Unknown Client'}
                />
            )}
        </div>
    );
}
