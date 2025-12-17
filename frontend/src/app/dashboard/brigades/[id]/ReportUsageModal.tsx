'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import styles from './ReportUsageModal.module.css';

interface ReportUsageModalProps {
    isOpen: boolean;
    brigadeId: string;
    clientId: string;
    itemId: string;
    itemName: string;
    availableQuantity: number;
    unit: string;
    onClose: () => void;
    onSuccess: () => void;
}

export default function ReportUsageModal({
    isOpen,
    brigadeId,
    clientId,
    itemId,
    itemName,
    availableQuantity,
    unit,
    onClose,
    onSuccess
}: ReportUsageModalProps) {
    const [quantity, setQuantity] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation: Quantity must be greater than 0
        const quantityNum = parseFloat(quantity);
        if (isNaN(quantityNum) || quantityNum <= 0) {
            setError('Quantity must be greater than 0');
            return;
        }

        // Validation: Quantity cannot exceed available
        if (quantityNum > availableQuantity) {
            setError(`Brigade only has ${availableQuantity} ${unit} available. Cannot report usage of ${quantityNum} ${unit}`);
            return;
        }

        try {
            setLoading(true);

            //Submit usage report to backend
            await api.reportMaterialUsage({
                brigadeId,
                itemId,
                quantity: quantityNum,
                clientId,
                usageDate: date,
                notes: notes || undefined
            });

            // Success!
            alert('✅ Material usage reported successfully!');

            // Reset form
            setQuantity('');
            setNotes('');
            setDate(new Date().toISOString().split('T')[0]);

            // Call refresh callback and close modal
            onSuccess();
            onClose();
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || 'Failed to report usage';
            setError(errorMsg);
            alert(`❌ ${errorMsg}`);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!loading) {
            setQuantity('');
            setNotes('');
            setDate(new Date().toISOString().split('T')[0]);
            setError('');
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={handleClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.header}>
                    <button
                        className={styles.closeButton}
                        onClick={handleClose}
                        disabled={loading}
                        aria-label="Close"
                    >
                        ✕
                    </button>
                    <h2 className={styles.title}>
                        <span className={styles.titleIcon}>📦</span>
                        Report Material Usage
                    </h2>
                </div>

                <div className={styles.content}>
                    <div className={styles.itemSummary}>
                        <div className={styles.itemName}>{itemName}</div>
                        <div className={styles.availableInfo}>
                            On hand: <strong>{availableQuantity} {unit}</strong>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className={styles.form}>
                        {/* Date Input */}
                        <div className={styles.formRow}>
                            <label htmlFor="date" className={styles.label}>Usage Date *</label>
                            <input
                                id="date"
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className={styles.input}
                                required
                                disabled={loading}
                            />
                        </div>

                        {/* Quantity Input */}
                        <div className={styles.formRow}>
                            <label htmlFor="quantity" className={styles.label}>
                                Quantity Used ({unit}) *
                            </label>
                            <input
                                id="quantity"
                                type="number"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className={styles.input}
                                placeholder="Enter quantity"
                                required
                                min="0"
                                step="1"
                                max={availableQuantity}
                                disabled={loading}
                            />
                            <div className={styles.hint}>
                                Maximum: {availableQuantity} {unit}
                            </div>
                        </div>

                        {/* Notes Input */}
                        <div className={styles.formRow}>
                            <label htmlFor="notes" className={styles.label}>Notes (Optional)</label>
                            <textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className={styles.textarea}
                                placeholder='E.g., "Block A, 1st floor", "Main panel installation"'
                                rows={3}
                                disabled={loading}
                            />
                        </div>

                        {error && <div className={styles.error}>{error}</div>}

                        {/* Action Buttons */}
                        <div className={styles.actions}>
                            <button
                                type="button"
                                onClick={handleClose}
                                className={styles.cancelButton}
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className={styles.submitButton}
                                disabled={loading || !quantity}
                            >
                                {loading ? 'Reporting...' : '✅ Report Usage'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
