import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { uploadReceipt } from '../middleware/upload';
import {
    getAllClients,
    getClientById,
    createClient,
    updateClient,
    deleteClient,
    addPayment,
    updateStatus,
    getAvailableClients
} from '../controllers/client.controller';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

router.get('/', getAllClients);
router.get('/available', getAvailableClients);
router.get('/:id', getClientById);
router.post('/', createClient);
router.put('/:id', updateClient);
router.delete('/:id', deleteClient);
router.post('/:id/payments', uploadReceipt.single('receipt'), addPayment);
router.patch('/:id/status', updateStatus);

export default router;
