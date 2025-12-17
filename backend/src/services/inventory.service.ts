import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class InventoryService {
    /**
     * Calculate current stock from transaction history
     * Formula: SUM(IN transactions) - SUM(OUT transactions)
     */
    async calculateCurrentStock(itemId: string): Promise<number> {
        const transactions = await prisma.inventoryTransaction.findMany({
            where: { inventoryItemId: itemId }
        });

        let stock = 0;
        for (const tx of transactions) {
            if (tx.type === 'IN') {
                stock += tx.quantity;
            } else if (tx.type === 'OUT') {
                stock -= tx.quantity;
            }
        }

        return stock;
    }

    /**
     * Get inventory item with calculated current stock
     */
    async getItemWithStock(itemId: string) {
        const item = await prisma.inventoryItem.findUnique({
            where: { id: itemId },
            include: {
                transactions: {
                    orderBy: { createdAt: 'desc' },
                    take: 10
                }
            }
        });

        if (!item) {
            throw new Error('Inventory item not found');
        }

        // Use cached currentStock instead of calculating
        const isLowStock = item.currentStock <= item.minLevel;

        return {
            ...item,
            currentStock: item.currentStock,
            isLowStock
        };
    }

    /**
     * STAGE 2: Add stock to warehouse (Introduction/Import)
     * Creates an IN transaction and updates cached stock
     * Uses Prisma transaction to ensure atomicity
     */
    async addStock(
        itemId: string,
        quantity: number,
        notes?: string,
        userId?: string
    ) {
        // Validation
        if (quantity <= 0) {
            throw new Error('Quantity must be positive');
        }

        // Verify item exists
        const item = await prisma.inventoryItem.findUnique({
            where: { id: itemId }
        });

        if (!item) {
            throw new Error('Inventory item not found');
        }

        // ATOMIC TRANSACTION: Both operations succeed or both fail
        await prisma.$transaction(async (tx) => {
            // 1. Create transaction record (history)
            await tx.inventoryTransaction.create({
                data: {
                    inventoryItemId: itemId,
                    type: 'IN',
                    quantity,
                    notes: notes || `${quantity} units arrived at warehouse`,
                    createdBy: userId
                }
            });

            // 2. Update cached stock in main table
            await tx.inventoryItem.update({
                where: { id: itemId },
                data: {
                    currentStock: {
                        increment: quantity
                    }
                }
            });
        });

        return this.getItemWithStock(itemId);
    }

    /**
     * STAGE 3: Issue stock to brigade (Exit/Issue)
     * STRICT VALIDATION: Check if sufficient stock is available
     * Uses Prisma transaction to ensure atomicity
     */
    async issueToBrigade(
        itemId: string,
        brigadeId: string,
        quantity: number,
        userId?: string
    ) {
        // Validation
        if (quantity <= 0) {
            throw new Error('Quantity must be positive');
        }

        // Verify item exists and get current stock
        const item = await prisma.inventoryItem.findUnique({
            where: { id: itemId }
        });

        if (!item) {
            throw new Error('Inventory item not found');
        }

        // STRICT CHECK: Verify sufficient stock using cached value
        if (item.currentStock < quantity) {
            throw new Error(
                `Insufficient stock! Requested: ${quantity}, Available: ${item.currentStock}`
            );
        }

        // Verify brigade exists
        const brigade = await prisma.brigade.findUnique({
            where: { id: brigadeId }
        });

        if (!brigade) {
            throw new Error('Brigade not found');
        }

        // ATOMIC TRANSACTION: Both operations succeed or both fail
        const transaction = await prisma.$transaction(async (tx) => {
            // 1. Create OUT transaction record (history)
            const txRecord = await tx.inventoryTransaction.create({
                data: {
                    inventoryItemId: itemId,
                    type: 'OUT',
                    quantity,
                    brigadeId,
                    notes: `Issued to brigade ${brigade.name}`,
                    createdBy: userId
                },
                include: {
                    brigade: true,
                    inventoryItem: true
                }
            });

            // 2. Update cached stock in main table
            await tx.inventoryItem.update({
                where: { id: itemId },
                data: {
                    currentStock: {
                        decrement: quantity
                    }
                }
            });

            return txRecord;
        });

        return transaction;
    }

    /**
     * STAGE 4: Get transaction history (Audit)
     * Returns all movements with formatted display text
     */
    async getTransactionHistory(itemId: string) {
        const transactions = await prisma.inventoryTransaction.findMany({
            where: { inventoryItemId: itemId },
            include: {
                brigade: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return transactions.map(tx => ({
            ...tx,
            display: tx.type === 'IN'
                ? `+${tx.quantity} arrived`
                : `-${tx.quantity} issued to ${tx.brigade?.name || 'Unknown'}`
        }));
    }

    /**
     * Get all inventory items with current stock calculated
     * Uses cached currentStock for performance
     */
    async getAllItemsWithStock() {
        const items = await prisma.inventoryItem.findMany({
            orderBy: { name: 'asc' }
        });

        // Use cached currentStock instead of calculating from history
        const itemsWithStock = items.map((item) => ({
            ...item,
            currentStock: item.currentStock,
            isLowStock: item.currentStock <= item.minLevel
        }));

        return itemsWithStock;
    }

    /**
     * Get low stock items (current stock <= minLevel)
     */
    async getLowStockItems() {
        const items = await this.getAllItemsWithStock();
        return items.filter(item => item.isLowStock);
    }

    /**
     * STAGE 3B: Report material usage (USED/INSTALLED)
     * Creates a USED transaction when brigade installs materials on client project
     * Does NOT affect warehouse stock (material already out)
     * Reduces brigade's on-hand liability
     */
    async reportUsage(
        brigadeId: string,
        itemId: string,
        quantity: number,
        clientId: string,
        usageDate?: string,
        notes?: string,
        userId?: string
    ) {
        // Validation
        if (quantity <= 0) {
            throw new Error('Quantity must be positive');
        }

        // Verify item exists
        const item = await prisma.inventoryItem.findUnique({
            where: { id: itemId }
        });

        if (!item) {
            throw new Error('Inventory item not found');
        }

        // Verify brigade exists
        const brigade = await prisma.brigade.findUnique({
            where: { id: brigadeId }
        });

        if (!brigade) {
            throw new Error('Brigade not found');
        }

        // Verify client exists
        const client = await prisma.client.findUnique({
            where: { id: clientId }
        });

        if (!client) {
            throw new Error('Client not found');
        }

        // Calculate brigade's current on-hand inventory for this item
        // Formula: SUM(OUT to brigade) - SUM(USED by brigade)
        const brigadeTransactions = await prisma.inventoryTransaction.findMany({
            where: {
                inventoryItemId: itemId,
                brigadeId: brigadeId,
                type: { in: ['OUT', 'USED'] }
            }
        });

        let brigadeOnHand = 0;
        for (const tx of brigadeTransactions) {
            if (tx.type === 'OUT') {
                brigadeOnHand += tx.quantity;
            } else if (tx.type === 'USED') {
                brigadeOnHand -= tx.quantity;
            }
        }

        // STRICT CHECK: Verify brigade has enough material
        if (brigadeOnHand < quantity) {
            throw new Error(
                `Insufficient stock! Brigade has ${brigadeOnHand} ${item.unit}, cannot use ${quantity}`
            );
        }

        // Create USED transaction record
        const transaction = await prisma.inventoryTransaction.create({
            data: {
                inventoryItemId: itemId,
                type: 'USED',
                quantity,
                brigadeId,
                clientId,
                usageDate: usageDate ? new Date(usageDate) : new Date(),
                notes: notes || `${quantity} ${item.unit} installed on ${client.name}`,
                createdBy: userId
            },
            include: {
                brigade: true,
                inventoryItem: true,
                client: true
            }
        });

        return transaction;
    }
}
