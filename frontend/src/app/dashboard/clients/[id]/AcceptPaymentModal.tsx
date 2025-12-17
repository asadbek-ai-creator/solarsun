'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import styles from './AcceptPaymentModal.module.css';

interface AcceptPaymentModalProps {
    isOpen: boolean;
    clientId: string;
    clientName: string;
    remainingAmount: number;
    onClose: () => void;
    onSuccess: () => void;
}

export default function AcceptPaymentModal({
    isOpen,
    clientId,
    clientName,
    remainingAmount,
    onClose,
    onSuccess
}: AcceptPaymentModalProps) {
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState('');
    const [receipt, setReceipt] = useState<File | null>(null);
    const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
            setError('Only JPG, PNG, and PDF files are allowed');
            return;
        }

        // Validate file size (5MB)
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            setError('File size must be less than 5MB');
            return;
        }

        setReceipt(file);
        setError('');

        // Create preview for images
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setReceiptPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            setReceiptPreview(null);
        }
    };

    const handleRemoveFile = () => {
        setReceipt(null);
        setReceiptPreview(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation 1: Amount must be greater than 0
        const amountNum = parseFloat(amount);
        if (isNaN(amountNum) || amountNum <= 0) {
            setError('Amount must be greater than 0');
            return;
        }

        // Validation 2: Amount should not exceed remaining
        if (amountNum > remainingAmount) {
            const confirmation = confirm(
                `⚠️ Warning: You are adding ${formatCurrency(amountNum)} which exceeds the remaining amount of ${formatCurrency(remainingAmount)}.\n\nDo you want to continue?`
            );
            if (!confirmation) {
                return;
            }
        }

        try {
            setLoading(true);

            // Create FormData for file upload
            const formData = new FormData();
            formData.append('amount', amountNum.toString());
            formData.append('paymentDate', date);
            if (notes) formData.append('notes', notes);
            if (receipt) formData.append('receipt', receipt);

            // Submit payment to backend
            await api.addPayment(clientId, formData);

            // Success!
            alert('✅ Payment recorded successfully!');

            // Reset form
            setAmount('');
            setNotes('');
            setDate(new Date().toISOString().split('T')[0]);
            setReceipt(null);
            setReceiptPreview(null);

            // Call refresh callback and close modal
            onSuccess();
            onClose();
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || 'Failed to record payment';
            setError(errorMsg);
            alert(`❌ ${errorMsg}`);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const handleClose = () => {
        if (!loading) {
            setAmount('');
            setNotes('');
            setDate(new Date().toISOString().split('T')[0]);
            setReceipt(null);
            setReceiptPreview(null);
            setError('');
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={handleClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2>💰 Accept Payment</h2>
                    <button
                        className={styles.closeButton}
                        onClick={handleClose}
                        disabled={loading}
                    >
                        ✕
                    </button>
                </div>

                <div className={styles.clientInfo}>
                    <div className={styles.clientName}>{clientName}</div>
                    <div className={styles.remainingInfo}>
                        Remaining: <strong>{formatCurrency(remainingAmount)}</strong>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className={styles.form}>
                    {/* Amount Input */}
                    <div className={styles.formGroup}>
                        <label htmlFor="amount">Amount (USD) *</label>
                        <input
                            id="amount"
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className={styles.input}
                            placeholder="Enter payment amount"
                            required
                            min="0"
                            step="1"
                            disabled={loading}
                        />
                    </div>

                    {/* Date Input */}
                    <div className={styles.formGroup}>
                        <label htmlFor="date">Payment Date *</label>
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

                    {/* Notes Input */}
                    <div className={styles.formGroup}>
                        <label htmlFor="notes">Notes (Optional)</label>
                        <textarea
                            id="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className={styles.textarea}
                            placeholder='E.g., "Advance payment", "Second installment"'
                            rows={3}
                            disabled={loading}
                        />
                    </div>

                    {/* Receipt Upload */}
                    <div className={styles.formGroup}>
                        <label htmlFor="receipt">Upload Receipt (Optional)</label>
                        <div className={styles.fileUploadWrapper}>
                            {!receipt ? (
                                <label htmlFor="receipt" className={styles.fileUploadLabel}>
                                    <input
                                        id="receipt"
                                        type="file"
                                        accept=".jpg,.jpeg,.png,.pdf"
                                        onChange={handleFileChange}
                                        className={styles.fileInput}
                                        disabled={loading}
                                    />
                                    <div className={styles.fileUploadContent}>
                                        <span className={styles.uploadIcon}>📎</span>
                                        <span className={styles.uploadText}>
                                            Click to upload or drag and drop
                                        </span>
                                        <span className={styles.uploadHint}>
                                            JPG, PNG or PDF (max 5MB)
                                        </span>
                                    </div>
                                </label>
                            ) : (
                                <div className={styles.filePreview}>
                                    {receiptPreview ? (
                                        <img
                                            src={receiptPreview}
                                            alt="Receipt preview"
                                            className={styles.previewImage}
                                        />
                                    ) : (
                                        <div className={styles.pdfPreview}>
                                            <span className={styles.pdfIcon}>📄</span>
                                            <span className={styles.fileName}>{receipt.name}</span>
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleRemoveFile}
                                        className={styles.removeButton}
                                        disabled={loading}
                                    >
                                        Remove
                                    </button>
                                </div>
                            )}
                        </div>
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
                            disabled={loading || !amount}
                        >
                            {loading ? 'Processing...' : '✅ Record Payment'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
