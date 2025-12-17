import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
    getAllBrigades,
    getBrigadeById,
    createBrigade,
    updateBrigade,
    deleteBrigade,
    assignBrigade,
    completeAssignment,
    assignBrigadeToProject,
    markProjectAsCompleted,
    updateBrigadeStatus,
    releaseBrigade,
    getAllAssignments,
    getAssignmentMaterialUsage
} from '../controllers/brigade.controller';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

router.get('/', getAllBrigades);
router.get('/:id', getBrigadeById);
router.post('/', createBrigade);
router.put('/:id', updateBrigade);
router.delete('/:id', deleteBrigade);
router.post('/:id/assign', assignBrigade);
router.patch('/assignments/:assignmentId/complete', completeAssignment);
router.patch('/:id/status', updateBrigadeStatus);

// New assignment logic routes
router.post('/assign-to-project', assignBrigadeToProject);
router.patch('/projects/:projectId/complete', markProjectAsCompleted);
router.patch('/:id/release', releaseBrigade);

// Report routes
router.get('/assignments/all', getAllAssignments);
router.get('/assignments/:assignmentId/material-usage', getAssignmentMaterialUsage);

export default router;
