import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { InventoryService } from '../services/inventory.service';

const prisma = new PrismaClient();
const inventoryService = new InventoryService();

// Get all inventory items with calculated stock
export const getAllInventoryItems = async (req: Request, res: Response): Promise<void> => {
    try {
        const items = await inventoryService.getAllItemsWithStock();
        res.json(items);
    } catch (error) {
        console.error('Get all inventory items error:', error);
        res.status(500).json({ error: 'Failed to fetch inventory items' });
    }
};

// Get single inventory item with calculated stock
export const getInventoryItemById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const item = await inventoryService.getItemWithStock(id);
        res.json(item);
    } catch (error) {
        console.error('Get inventory item by ID error:', error);
        if (error instanceof Error && error.message === 'Inventory item not found') {
            res.status(404).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Failed to fetch inventory item' });
        }
    }
};

// STAGE 1: Cartotheque - Create new inventory item (no stock initially)
export const createInventoryItem = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, category, unit, minLevel, maxLevel } = req.body;

        // Validate required fields (quantity is no longer required)
        if (!name || !category || !unit) {
            res.status(400).json({
                error: 'Name, category, and unit are required'
            });
            return;
        }

        const item = await prisma.inventoryItem.create({
            data: {
                name,
                category,
                unit,
                minLevel: minLevel || 10,
                maxLevel: maxLevel || 100
            }
        });

        // Return item with stock (will be 0)
        const itemWithStock = await inventoryService.getItemWithStock(item.id);
        res.status(201).json(itemWithStock);
    } catch (error) {
        console.error('Create inventory item error:', error);
        res.status(500).json({ error: 'Failed to create inventory item' });
    }
};

// Update inventory item (name, category, etc. - NOT quantity)
export const updateInventoryItem = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, category, unit, minLevel, maxLevel } = req.body;

        const item = await prisma.inventoryItem.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(category && { category }),
                ...(unit && { unit }),
                ...(minLevel !== undefined && { minLevel }),
                ...(maxLevel !== undefined && { maxLevel })
            }
        });

        const itemWithStock = await inventoryService.getItemWithStock(id);
        res.json(itemWithStock);
    } catch (error) {
        console.error('Update inventory item error:', error);
        res.status(500).json({ error: 'Failed to update inventory item' });
    }
};

// Delete inventory item
export const deleteInventoryItem = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        await prisma.inventoryItem.delete({
            where: { id }
        });

        res.json({ message: 'Inventory item deleted successfully' });
    } catch (error) {
        console.error('Delete inventory item error:', error);
        res.status(500).json({ error: 'Failed to delete inventory item' });
    }
};

// Get low stock items
export const getLowStockItems = async (req: Request, res: Response): Promise<void> => {
    try {
        const lowStockItems = await inventoryService.getLowStockItems();
        res.json(lowStockItems);
    } catch (error) {
        console.error('Get low stock items error:', error);
        res.status(500).json({ error: 'Failed to fetch low stock items' });
    }
};

// STAGE 2: Introduction - Add stock to warehouse (IN transaction)
export const addStockToWarehouse = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { quantity, notes } = req.body;
        const userId = (req as any).userId; // From auth middleware

        // Input validation
        if (!quantity || typeof quantity !== 'number') {
            res.status(400).json({ error: 'Quantity is required and must be a number' });
            return;
        }

        if (quantity <= 0) {
            res.status(400).json({ error: 'Quantity must be greater than 0' });
            return;
        }

        const result = await inventoryService.addStock(id, quantity, notes, userId);
        res.json(result);
    } catch (error) {
        console.error('Add stock error:', error);
        res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to add stock' });
    }
};

// STAGE 3: Issue to brigade - Remove stock (OUT transaction) with strict validation
export const issueStockToBrigade = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { brigadeId, quantity } = req.body;
        const userId = (req as any).userId;

        // Input validation
        if (!brigadeId) {
            res.status(400).json({ error: 'Brigade ID is required' });
            return;
        }

        if (!quantity || typeof quantity !== 'number') {
            res.status(400).json({ error: 'Quantity is required and must be a number' });
            return;
        }

        if (quantity <= 0) {
            res.status(400).json({ error: 'Quantity must be greater than 0' });
            return;
        }

        const result = await inventoryService.issueToBrigade(id, brigadeId, quantity, userId);
        res.json(result);
    } catch (error) {
        console.error('Issue stock error:', error);
        if (error instanceof Error && error.message.includes('Insufficient stock')) {
            res.status(400).json({ error: error.message });
        } else if (error instanceof Error && error.message.includes('not found')) {
            res.status(404).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Failed to issue stock' });
        }
    }
};

// STAGE 4: Audit - Get transaction history
export const getTransactionHistory = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const history = await inventoryService.getTransactionHistory(id);
        res.json(history);
    } catch (error) {
        console.error('Get transaction history error:', error);
        res.status(500).json({ error: 'Failed to fetch transaction history' });
    }
};

// Get current stock for an item
export const getCurrentStock = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const stock = await inventoryService.calculateCurrentStock(id);
        res.json({ stock });
    } catch (error) {
        console.error('Get current stock error:', error);
        res.status(500).json({ error: 'Failed to get current stock' });
    }
};

// STAGE 3B: Report material usage - Brigade reports installation/usage
export const reportMaterialUsage = async (req: Request, res: Response): Promise<void> => {
    try {
        const { brigadeId, itemId, quantity, clientId, usageDate, notes } = req.body;
        const userId = (req as any).userId;

        // Input validation
        if (!brigadeId) {
            res.status(400).json({ error: 'Brigade ID is required' });
            return;
        }

        if (!itemId) {
            res.status(400).json({ error: 'Item ID is required' });
            return;
        }

        if (!clientId) {
            res.status(400).json({ error: 'Client ID is required' });
            return;
        }

        if (!quantity || typeof quantity !== 'number') {
            res.status(400).json({ error: 'Quantity is required and must be a number' });
            return;
        }

        if (quantity <= 0) {
            res.status(400).json({ error: 'Quantity must be greater than 0' });
            return;
        }

        const result = await inventoryService.reportUsage(
            brigadeId,
            itemId,
            quantity,
            clientId,
            usageDate,
            notes,
            userId
        );

        res.status(201).json(result);
    } catch (error) {
        console.error('Report usage error:', error);
        if (error instanceof Error && error.message.includes('Insufficient stock')) {
            res.status(400).json({ error: error.message });
        } else if (error instanceof Error && error.message.includes('not found')) {
            res.status(404).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Failed to report usage' });
        }
    }
};
