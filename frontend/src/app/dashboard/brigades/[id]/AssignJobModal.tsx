'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import type { Client } from '@/types';
import styles from './AssignJobModal.module.css';

interface AssignJobModalProps {
    isOpen: boolean;
    brigadeId: string;
    brigadeName: string;
    onClose: () => void;
    onSuccess: () => void;
}

export default function AssignJobModal({
    isOpen,
    brigadeId,
    brigadeName,
    onClose,
    onSuccess
}: AssignJobModalProps) {
    const [clients, setClients] = useState<Client[]>([]);
    const [selectedClientId, setSelectedClientId] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            fetchAvailableClients();
        }
    }, [isOpen]);

    const fetchAvailableClients = async () => {
        try {
            setLoading(true);
            const data = await api.getAvailableClients();
            setClients(data);
            setError('');
        } catch (err: any) {
            setError('Failed to load available clients');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedClientId) {
            setError('Please select a client');
            return;
        }

        try {
            setLoading(true);
            setError('');

            await api.assignBrigadeToProject(brigadeId, selectedClientId);

            alert('✅ Brigade assigned successfully!');
            onSuccess();
            onClose();
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || 'Failed to assign brigade';
            setError(errorMsg);
            alert(`❌ ${errorMsg}`);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2>📋 Assign Job to {brigadeName}</h2>
                    <button className={styles.closeButton} onClick={onClose}>
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className={styles.form}>
                    <div className={styles.formGroup}>
                        <label htmlFor="client">Select Client *</label>
                        {loading && clients.length === 0 ? (
                            <p className={styles.loadingText}>Loading available clients...</p>
                        ) : clients.length === 0 ? (
                            <p className={styles.emptyText}>
                                No available clients. All clients are either assigned or completed.
                            </p>
                        ) : (
                            <select
                                id="client"
                                value={selectedClientId}
                                onChange={(e) => setSelectedClientId(e.target.value)}
                                className={styles.select}
                                required
                            >
                                <option value="">-- Select a client --</option>
                                {clients.map((client) => (
                                    <option key={client.id} value={client.id}>
                                        {client.name} ({client.address}){client.systemSize ? ` - ${client.systemSize}kW` : ''}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>

                    {error && <div className={styles.error}>{error}</div>}

                    <div className={styles.actions}>
                        <button
                            type="button"
                            onClick={onClose}
                            className={styles.cancelButton}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={styles.submitButton}
                            disabled={loading || !selectedClientId || clients.length === 0}
                        >
                            {loading ? 'Assigning...' : '✅ Assign Job'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
