import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
    getAllInventoryItems,
    getInventoryItemById,
    createInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    getLowStockItems,
    addStockToWarehouse,
    issueStockToBrigade,
    getTransactionHistory,
    getCurrentStock,
    reportMaterialUsage
} from '../controllers/inventory.controller';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// ============================================
// QUERY OPERATIONS (Read-only)
// ============================================
router.get('/', getAllInventoryItems);              // Get all items with stock
router.get('/low-stock', getLowStockItems);         // Get low stock alerts

// ============================================
// STAGE 1: Cartotheque - Item Management
// ============================================
router.post('/', createInventoryItem);              // Create new item catalog entry

// ============================================
// PHYSICAL STOCK OPERATIONS (Must be before /:id)
// ============================================
router.post('/:id/add', addStockToWarehouse);       // STAGE 2: Add stock (IN)
router.post('/:id/issue', issueStockToBrigade);     // STAGE 3: Issue to brigade (OUT)
router.post('/report-usage', reportMaterialUsage);  // STAGE 3B: Report usage (USED)

// ============================================
// STAGE 4: Audit & Information
// ============================================
router.get('/:id/transactions', getTransactionHistory);  // View history
router.get('/:id/stock', getCurrentStock);               // Get current stock

// ============================================
// METADATA OPERATIONS (Don't affect stock)
// ============================================
router.get('/:id', getInventoryItemById);           // Get single item
router.put('/:id', updateInventoryItem);            // Update name, category, etc.
router.delete('/:id', deleteInventoryItem);         // Delete item

export default router;
