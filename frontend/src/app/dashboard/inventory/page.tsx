'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';
import styles from './inventory.module.css';

interface InventoryItem {
    id: string;
    name: string;
    category: string;
    unit: string;
    minLevel: number;
    maxLevel: number;
    currentStock: number;
    isLowStock: boolean;
}

interface Brigade {
    id: string;
    name: string;
    status: string;
}

// 📌 STAGE 1: Modal State Types
type ActionType = 'ADD' | 'ISSUE' | 'CREATE';

interface ModalState {
    isOpen: boolean;
    activeItem: InventoryItem | null;
    actionType: ActionType | null;
}

export default function InventoryPage() {
    const { t } = useLanguage();
    const [items, setItems] = useState<InventoryItem[]>([]);
    const [brigades, setBrigades] = useState<Brigade[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // 📌 STAGE 1: Modal State Management
    const [modalState, setModalState] = useState<ModalState>({
        isOpen: false,
        activeItem: null,
        actionType: null
    });

    // Form state
    const [quantity, setQuantity] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [brigadeId, setBrigadeId] = useState<string>('');
    const [formError, setFormError] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Create new item form state
    const [name, setName] = useState<string>('');
    const [category, setCategory] = useState<string>('');
    const [unit, setUnit] = useState<string>('');
    const [minLevel, setMinLevel] = useState<string>('10');
    const [maxLevel, setMaxLevel] = useState<string>('100');

    // History modal state
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [historyLogs, setHistoryLogs] = useState<any[]>([]);
    const [historyItemName, setHistoryItemName] = useState<string>('');

    // Fetch inventory data
    const fetchInventory = async () => {
        try {
            setLoading(true);
            const data = await api.getAllInventoryItems();
            setItems(data);
        } catch (err) {
            setError(t('inventory.failed_to_load'));
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // Fetch brigades data
    const fetchBrigades = async () => {
        try {
            const data = await api.getAllBrigades();
            setBrigades(data);
        } catch (err) {
            console.error('Failed to load brigades:', err);
        }
    };

    useEffect(() => {
        fetchInventory();
        fetchBrigades();
    }, []);

    // 📌 STAGE 2: Control Functions - Open Modal
    const openModal = (item: InventoryItem, action: ActionType) => {
        setModalState({
            isOpen: true,
            activeItem: item,
            actionType: action
        });
        // Reset form
        setQuantity('');
        setNotes('');
        setBrigadeId('');
        setFormError('');
        setName('');
        setCategory('');
        setUnit('');
        setMinLevel('10');
        setMaxLevel('100');
    };

    // 📌 STAGE 2: Control Functions - Close Modal
    const closeModal = () => {
        setModalState({
            isOpen: false,
            activeItem: null,
            actionType: null
        });
        setQuantity('');
        setNotes('');
        setBrigadeId('');
        setFormError('');
        setName('');
        setCategory('');
        setUnit('');
        setMinLevel('10');
        setMaxLevel('100');
    };

    // Open modal for creating new item
    const openCreateModal = () => {
        setModalState({
            isOpen: true,
            activeItem: null,
            actionType: 'CREATE'
        });
        // Reset form
        setQuantity('');
        setNotes('');
        setBrigadeId('');
        setFormError('');
        setName('');
        setCategory('');
        setUnit('');
        setMinLevel('10');
        setMaxLevel('100');
    };

    // 📌 STAGE 4: Form Submission Handler
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError('');

        const action = modalState.actionType;

        // CREATE mode validation
        if (action === 'CREATE') {
            if (!name.trim()) {
                setFormError(t('inventory.enter_item_name'));
                return;
            }
            if (!category.trim()) {
                setFormError(t('inventory.enter_category'));
                return;
            }
            if (!unit.trim()) {
                setFormError(t('inventory.enter_unit'));
                return;
            }
            const min = Number(minLevel);
            const max = Number(maxLevel);
            if (isNaN(min) || min <= 0) {
                setFormError(t('inventory.min_positive'));
                return;
            }
            if (isNaN(max) || max <= 0) {
                setFormError(t('inventory.max_positive'));
                return;
            }
            if (max <= min) {
                setFormError(t('inventory.max_greater_min'));
                return;
            }

            try {
                setIsSubmitting(true);
                await api.createInventoryItem({
                    name: name.trim(),
                    category: category.trim(),
                    unit: unit.trim(),
                    minLevel: min,
                    maxLevel: max
                });

                await fetchInventory();
                closeModal();

                setTimeout(() => {
                    alert(t('inventory.created_successfully'));
                }, 100);
            } catch (error: any) {
                console.error('Create item error:', error);
                setFormError(`❌ Failed to create item: ${error.response?.data?.error || error.message}`);
            } finally {
                setIsSubmitting(false);
            }
            return;
        }

        // ADD/ISSUE mode validation
        const qty = Number(quantity);
        if (isNaN(qty) || qty <= 0) {
            setFormError(t('inventory.enter_valid_number'));
            return;
        }

        if (action === 'ISSUE' && !brigadeId.trim()) {
            setFormError(t('inventory.brigade_required'));
            return;
        }

        if (!modalState.activeItem) return;

        try {
            setIsSubmitting(true);

            const itemName = modalState.activeItem.name;

            if (action === 'ADD') {
                await api.addStockToWarehouse(modalState.activeItem.id, qty, notes);
            } else if (action === 'ISSUE') {
                await api.issueStockToBrigade(modalState.activeItem.id, brigadeId.trim(), qty);
            }

            // Refresh inventory and close modal first
            await fetchInventory();
            closeModal();

            // Show success message after modal is closed to prevent DOM conflicts
            setTimeout(() => {
                if (action === 'ADD') {
                    alert(t('inventory.added_successfully'));
                } else {
                    alert(t('inventory.issued_successfully'));
                }
            }, 100);
        } catch (error: any) {
            console.error('Operation error:', error);
            const errorMessage = error.response?.data?.error || error.message;

            if (errorMessage.includes('Insufficient stock') || errorMessage.includes('insufficient')) {
                setFormError(t('inventory.insufficient_stock'));
            } else {
                setFormError(t('inventory.operation_failed'));
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Button handlers
    const handleAddStock = (item: InventoryItem) => {
        openModal(item, 'ADD');
    };

    const handleIssue = (item: InventoryItem) => {
        openModal(item, 'ISSUE');
    };

    // STAGE 4: View Transaction History (Audit)
    const handleHistory = async (itemId: string, itemName: string) => {
        try {
            const transactions = await api.getInventoryTransactions(itemId);

            setHistoryItemName(itemName);
            setHistoryLogs(transactions || []);
            setHistoryModalOpen(true);
        } catch (error: any) {
            console.error('Fetch history error:', error);
            alert(`❌ Failed to load history: ${error.response?.data?.error || error.message}`);
        }
    };

    // Close history modal
    const closeHistoryModal = () => {
        setHistoryModalOpen(false);
        setHistoryLogs([]);
        setHistoryItemName('');
    };

    if (loading) {
        return (
            <div className={styles.container}>
                <div className={styles.spinner}>{t('inventory.loading_inventory')}</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.container}>
                <div className={styles.error}>{error}</div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div>
                    <h1>{t('inventory.title')}</h1>
                    <p>{t('inventory.subtitle')}</p>
                </div>
                <button className={styles.btnNewItem} onClick={openCreateModal}>
                    {t('inventory.new_item')}
                </button>
            </div>

            <div className={styles.grid}>
                {items.map((item) => (
                    <div key={item.id} className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h3>{item.name}</h3>
                            <span className={styles.category}>{item.category}</span>
                        </div>

                        <div className={styles.stockInfo}>
                            <div className={styles.stockNumber}>
                                <span className={styles.stockValue}>{item.currentStock}</span>
                                <span className={styles.stockUnit}>{item.unit}</span>
                            </div>

                            {item.isLowStock ? (
                                <span className={`${styles.badge} ${styles.badgeWarning}`}>
                                    {t('inventory.low_stock')}
                                </span>
                            ) : (
                                <span className={`${styles.badge} ${styles.badgeSuccess}`}>
                                    {t('inventory.in_stock')}
                                </span>
                            )}
                        </div>

                        <div className={styles.levels}>
                            <div className={styles.levelItem}>
                                <span className={styles.levelLabel}>{t('inventory.min_level')}:</span>
                                <span className={styles.levelValue}>{item.minLevel}</span>
                            </div>
                            <div className={styles.levelItem}>
                                <span className={styles.levelLabel}>{t('inventory.max_level')}:</span>
                                <span className={styles.levelValue}>{item.maxLevel}</span>
                            </div>
                        </div>

                        <div className={styles.progressBar}>
                            <div
                                className={`${styles.progressFill} ${item.isLowStock ? styles.progressWarning : styles.progressSuccess}`}
                                style={{
                                    width: `${Math.min((item.currentStock / item.maxLevel) * 100, 100)}%`
                                }}
                            />
                        </div>

                        <div className={styles.cardActions}>
                            <button
                                className={styles.btnPrimary}
                                onClick={() => handleAddStock(item)}
                            >
                                {t('inventory.add_stock')}
                            </button>
                            <button
                                className={styles.btnSecondary}
                                onClick={() => handleIssue(item)}
                            >
                                {t('inventory.issue')}
                            </button>
                            <button
                                className={styles.btnSecondary}
                                onClick={() => handleHistory(item.id, item.name)}
                            >
                                {t('inventory.history')}
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {items.length === 0 && (
                <div className={styles.empty}>
                    <p>{t('inventory.no_inventory')}</p>
                </div>
            )}

            {/* 📌 STAGE 3: Modal Window UI */}
            {modalState.isOpen && (
                <div className={styles.modalOverlay} onClick={closeModal}>
                    <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h2>
                                {modalState.actionType === 'CREATE' ? t('inventory.add_new_item') :
                                    modalState.actionType === 'ADD' ? t('inventory.add_stock_title') : t('inventory.issue_stock_title')}
                            </h2>
                            <button className={styles.closeBtn} onClick={closeModal}>
                                ✕
                            </button>
                        </div>

                        <div className={styles.modalBody}>
                            {modalState.actionType !== 'CREATE' && modalState.activeItem && (
                                <div className={styles.itemInfo}>
                                    <strong>{modalState.activeItem.name}</strong>
                                    <span className={styles.currentStock}>
                                        {t('inventory.current_stock')}: {modalState.activeItem.currentStock} {modalState.activeItem.unit}
                                    </span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                {modalState.actionType === 'CREATE' ? (
                                    <>
                                        <div className={styles.formGroup}>
                                            <label htmlFor="name">{t('inventory.name')}</label>
                                            <input
                                                id="name"
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                placeholder="e.g., Tesla Powerwall"
                                                required
                                                autoFocus
                                            />
                                        </div>

                                        <div className={styles.formGroup}>
                                            <label htmlFor="category">{t('inventory.category')}</label>
                                            <input
                                                id="category"
                                                type="text"
                                                value={category}
                                                onChange={(e) => setCategory(e.target.value)}
                                                placeholder="e.g., Batteries"
                                                required
                                            />
                                        </div>

                                        <div className={styles.formGroup}>
                                            <label htmlFor="unit">{t('inventory.unit')}</label>
                                            <input
                                                id="unit"
                                                type="text"
                                                value={unit}
                                                onChange={(e) => setUnit(e.target.value)}
                                                placeholder="e.g., pcs, m, kg"
                                                required
                                            />
                                        </div>

                                        <div className={styles.formGroup}>
                                            <label htmlFor="minLevel">{t('inventory.min_level')} *</label>
                                            <input
                                                id="minLevel"
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={minLevel}
                                                onChange={(e) => setMinLevel(e.target.value)}
                                                placeholder="Minimum stock threshold"
                                                required
                                            />
                                        </div>

                                        <div className={styles.formGroup}>
                                            <label htmlFor="maxLevel">{t('inventory.max_level')} *</label>
                                            <input
                                                id="maxLevel"
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={maxLevel}
                                                onChange={(e) => setMaxLevel(e.target.value)}
                                                placeholder="Maximum stock capacity"
                                                required
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className={styles.formGroup}>
                                            <label htmlFor="quantity">
                                                {t('inventory.quantity')} ({modalState.activeItem?.unit}) *
                                            </label>
                                            <input
                                                id="quantity"
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={quantity}
                                                onChange={(e) => setQuantity(e.target.value)}
                                                placeholder="Enter quantity"
                                                required
                                                autoFocus
                                            />
                                        </div>

                                        {modalState.actionType === 'ADD' ? (
                                            <div className={styles.formGroup}>
                                                <label htmlFor="notes">{t('inventory.notes')}</label>
                                                <textarea
                                                    id="notes"
                                                    value={notes}
                                                    onChange={(e) => setNotes(e.target.value)}
                                                    placeholder="e.g., Shipment arrived from supplier"
                                                    rows={3}
                                                />
                                            </div>
                                        ) : (
                                            <div className={styles.formGroup}>
                                                <label htmlFor="brigadeId">{t('inventory.brigade')}</label>
                                                <select className="w-full px-4 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 appearance-none cursor-pointer"
                                                    id="brigadeId"
                                                    value={brigadeId}
                                                    onChange={(e) => setBrigadeId(e.target.value)}
                                                    required
                                                >
                                                    <option className='' value="">{t('inventory.select_brigade')}</option>
                                                    {brigades.map((brigade) => (
                                                        <option key={brigade.id} value={brigade.id}>
                                                            {brigade.name} ({brigade.status})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                    </>
                                )}

                                {formError && (
                                    <div className={styles.formError}>{formError}</div>
                                )}

                                <div className={styles.modalActions}>
                                    <button
                                        type="button"
                                        className={styles.btnCancel}
                                        onClick={closeModal}
                                        disabled={isSubmitting}
                                    >
                                        {t('common.cancel')}
                                    </button>
                                    <button
                                        type="submit"
                                        className={styles.btnSave}
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? t('inventory.saving') : t('inventory.save')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* 📌 History Modal Window */}
            {historyModalOpen && (
                <div className={styles.modalOverlay} onClick={closeHistoryModal}>
                    <div className={styles.historyModalBox} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h2>{t('inventory.transaction_history')} - {historyItemName}</h2>
                            <button className={styles.closeBtn} onClick={closeHistoryModal}>
                                ✕
                            </button>
                        </div>

                        <div className={styles.modalBody}>
                            {historyLogs.length === 0 ? (
                                <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', padding: '2rem' }}>
                                    {t('inventory.no_transaction_history')}
                                </p>
                            ) : (
                                <table className={styles.historyTable}>
                                    <thead>
                                        <tr>
                                            <th>{t('inventory.time')}</th>
                                            <th>{t('inventory.type')}</th>
                                            <th>{t('inventory.quantity')}</th>
                                            <th>{t('inventory.notes')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {historyLogs.map((log: any, index: number) => {
                                            const isIn = log.type === 'IN';
                                            const date = new Date(log.createdAt);
                                            const formattedDate = date.toLocaleString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            });

                                            return (
                                                <tr key={log.id || index} className={styles.historyTableRow}>
                                                    <td>{formattedDate}</td>
                                                    <td>
                                                        <span className={isIn ? styles.typeIn : styles.typeOut}>
                                                            {isIn ? '📥 IN' : '📤 OUT'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className={isIn ? styles.typeIn : styles.typeOut}>
                                                            {isIn ? '+' : '-'}{log.quantity}
                                                        </span>
                                                    </td>
                                                    <td>{log.notes || (log.brigade?.name ? `${t('inventory.issued_to')} ${log.brigade.name}` : '-')}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        <div className={styles.modalActions}>
                            <button
                                type="button"
                                className={styles.btnCancel}
                                onClick={closeHistoryModal}
                            >
                                {t('inventory.close')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
