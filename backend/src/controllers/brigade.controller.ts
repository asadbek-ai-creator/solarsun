import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import * as brigadeService from '../services/brigade.service';

const prisma = new PrismaClient();

export const getAllBrigades = async (req: Request, res: Response): Promise<void> => {
    try {
        const brigades = await prisma.brigade.findMany({
            include: {
                assignments: {
                    where: {
                        endDate: null // Only active assignments
                    },
                    include: {
                        client: true
                    }
                }
            },
            orderBy: {
                name: 'asc'
            }
        });

        res.json(brigades);
    } catch (error) {
        console.error('Get all brigades error:', error);
        res.status(500).json({ error: 'Failed to fetch brigades' });
    }
};

export const getBrigadeById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const brigade = await brigadeService.getBrigadeById(id);
        res.json(brigade);
    } catch (error: any) {
        console.error('Get brigade by ID error:', error);
        if (error.message === 'Brigade not found') {
            res.status(404).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Failed to fetch brigade' });
        }
    }
};

export const createBrigade = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, leaderName, phoneNumber, positions, members } = req.body;

        // Validate required fields
        if (!name) {
            res.status(400).json({ error: 'Brigade name is required' });
            return;
        }

        const brigade = await prisma.brigade.create({
            data: {
                name,
                leaderName,
                phoneNumber,
                positions,
                members: members || 1,
                status: 'FREE'
            }
        });

        res.status(201).json(brigade);
    } catch (error) {
        console.error('Create brigade error:', error);
        res.status(500).json({ error: 'Failed to create brigade' });
    }
};

export const updateBrigade = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, members, status } = req.body;

        const brigade = await prisma.brigade.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(members !== undefined && { members }),
                ...(status && { status })
            }
        });

        res.json(brigade);
    } catch (error) {
        console.error('Update brigade error:', error);
        res.status(500).json({ error: 'Failed to update brigade' });
    }
};

export const deleteBrigade = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        // Check if brigade has active assignments
        const activeAssignments = await prisma.assignment.findMany({
            where: {
                brigadeId: id,
                endDate: null
            }
        });

        if (activeAssignments.length > 0) {
            res.status(400).json({
                error: 'Cannot delete brigade with active assignments'
            });
            return;
        }

        await prisma.brigade.delete({
            where: { id }
        });

        res.json({ message: 'Brigade deleted successfully' });
    } catch (error) {
        console.error('Delete brigade error:', error);
        res.status(500).json({ error: 'Failed to delete brigade' });
    }
};

export const assignBrigade = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { clientId, location, notes } = req.body;

        if (!clientId) {
            res.status(400).json({ error: 'Client ID is required' });
            return;
        }

        // Check if brigade exists
        const brigade = await prisma.brigade.findUnique({
            where: { id }
        });

        if (!brigade) {
            res.status(404).json({ error: 'Brigade not found' });
            return;
        }

        // Check if client exists
        const client = await prisma.client.findUnique({
            where: { id: clientId }
        });

        if (!client) {
            res.status(404).json({ error: 'Client not found' });
            return;
        }

        // Create assignment and update brigade status
        const assignment = await prisma.$transaction(async (tx) => {
            // End any previous assignments for this brigade
            await tx.assignment.updateMany({
                where: {
                    brigadeId: id,
                    endDate: null
                },
                data: {
                    endDate: new Date()
                }
            });

            // Create new assignment
            const newAssignment = await tx.assignment.create({
                data: {
                    brigadeId: id,
                    clientId,
                    location: location || client.address,
                    notes
                },
                include: {
                    brigade: true,
                    client: true
                }
            });

            // Update brigade status to BUSY
            await tx.brigade.update({
                where: { id },
                data: { status: 'BUSY' }
            });

            return newAssignment;
        });

        res.status(201).json(assignment);
    } catch (error) {
        console.error('Assign brigade error:', error);
        res.status(500).json({ error: 'Failed to assign brigade' });
    }
};

export const completeAssignment = async (req: Request, res: Response): Promise<void> => {
    try {
        const { assignmentId } = req.params;

        const assignment = await prisma.assignment.findUnique({
            where: { id: assignmentId }
        });

        if (!assignment) {
            res.status(404).json({ error: 'Assignment not found' });
            return;
        }

        // Complete assignment and update brigade status
        await prisma.$transaction(async (tx) => {
            // Mark assignment as completed
            await tx.assignment.update({
                where: { id: assignmentId },
                data: {
                    endDate: new Date()
                }
            });

            // Check if brigade has any other active assignments
            const activeAssignments = await tx.assignment.findMany({
                where: {
                    brigadeId: assignment.brigadeId,
                    endDate: null
                }
            });

            // If no active assignments, mark brigade as FREE
            if (activeAssignments.length === 0) {
                await tx.brigade.update({
                    where: { id: assignment.brigadeId },
                    data: { status: 'FREE' }
                });
            }
        });

        res.json({ message: 'Assignment completed successfully' });
    } catch (error) {
        console.error('Complete assignment error:', error);
        res.status(500).json({ error: 'Failed to complete assignment' });
    }
};

/**
 * Assign a brigade to a project (client)
 * Validates that the brigade is not currently busy and client is available
 */
export const assignBrigadeToProject = async (req: Request, res: Response): Promise<void> => {
    try {
        const { brigadeId, projectId } = req.body;

        if (!brigadeId || !projectId) {
            res.status(400).json({ error: 'Brigade ID and Project ID are required' });
            return;
        }

        // Check if brigade exists and get current status
        const brigade = await prisma.brigade.findUnique({
            where: { id: brigadeId },
            include: { currentClient: true }
        });

        if (!brigade) {
            res.status(404).json({ error: 'Brigade not found' });
            return;
        }

        // VALIDATION 1: Check if brigade is currently busy
        if (brigade.status === 'BUSY') {
            res.status(400).json({
                error: 'Brigade is currently busy',
                currentProject: brigade.currentClient?.name || 'Unknown'
            });
            return;
        }

        // Check if project (client) exists
        const project = await prisma.client.findUnique({
            where: { id: projectId }
        });

        if (!project) {
            res.status(404).json({ error: 'Project not found' });
            return;
        }

        // VALIDATION 2: Check if client already has an assigned brigade
        if (project.assignedBrigadeId) {
            res.status(400).json({
                error: 'Client already has an assigned brigade',
                assignedBrigadeId: project.assignedBrigadeId
            });
            return;
        }

        // Perform assignment in a transaction (4 operations)
        const result = await prisma.$transaction(async (tx) => {
            // Operation 1 & 2: Update brigade status to BUSY
            const updatedBrigade = await tx.brigade.update({
                where: { id: brigadeId },
                data: { status: 'BUSY' }
            });

            // Operation 3: Update client - set status to IN_PROGRESS and link brigade
            const updatedProject = await tx.client.update({
                where: { id: projectId },
                data: {
                    status: 'IN_PROGRESS',
                    assignedBrigadeId: brigadeId
                }
            });

            // Operation 4: Create new Assignment record
            const assignment = await tx.assignment.create({
                data: {
                    brigadeId: brigadeId,
                    clientId: projectId,
                    location: project.address,
                    startDate: new Date(),
                    notes: `Assigned via workflow at ${new Date().toISOString()}`
                }
            });

            return {
                brigade: updatedBrigade,
                project: updatedProject,
                assignment: assignment
            };
        });

        res.status(200).json({
            message: 'Brigade assigned to project successfully',
            brigade: result.brigade,
            project: result.project,
            assignment: result.assignment
        });
    } catch (error) {
        console.error('Assign brigade to project error:', error);
        res.status(500).json({ error: 'Failed to assign brigade to project' });
    }
};

/**
 * Mark a project as completed
 * Automatically frees up the assigned brigade
 */
export const markProjectAsCompleted = async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId } = req.params;

        if (!projectId) {
            res.status(400).json({ error: 'Project ID is required' });
            return;
        }

        // Get project with assigned brigade
        const project = await prisma.client.findUnique({
            where: { id: projectId },
            include: { assignedBrigade: true }
        });

        if (!project) {
            res.status(404).json({ error: 'Project not found' });
            return;
        }

        // Perform completion in a transaction
        const result = await prisma.$transaction(async (tx) => {
            // Update project: set status to COMPLETED and remove brigade link
            const updatedProject = await tx.client.update({
                where: { id: projectId },
                data: {
                    status: 'COMPLETED',
                    assignedBrigadeId: null
                }
            });

            // If there was an assigned brigade, free it up
            let updatedBrigade = null;
            if (project.assignedBrigadeId) {
                updatedBrigade = await tx.brigade.update({
                    where: { id: project.assignedBrigadeId },
                    data: { status: 'FREE' }
                });
            }

            return { project: updatedProject, brigade: updatedBrigade };
        });

        res.status(200).json({
            message: 'Project marked as completed successfully',
            project: result.project,
            freedBrigade: result.brigade
        });
    } catch (error) {
        console.error('Mark project as completed error:', error);
        res.status(500).json({ error: 'Failed to mark project as completed' });
    }
};

export const updateBrigadeStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || (status !== 'FREE' && status !== 'BUSY')) {
            res.status(400).json({ error: 'Invalid status. Must be FREE or BUSY' });
            return;
        }

        // Check if brigade exists
        const existingBrigade = await prisma.brigade.findUnique({
            where: { id }
        });

        if (!existingBrigade) {
            res.status(404).json({ error: 'Brigade not found' });
            return;
        }

        const brigade = await prisma.brigade.update({
            where: { id },
            data: { status }
        });

        res.json(brigade);
    } catch (error) {
        console.error('Update brigade status error:', error);
        res.status(500).json({ error: 'Failed to update brigade status' });
    }
};

/**
 * Release a brigade from its current assignment
 * Changes brigade status to FREE and updates client status
 */
export const releaseBrigade = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        const result = await brigadeService.releaseBrigade(id);

        res.status(200).json({
            message: 'Brigade released successfully',
            brigade: result.brigade,
            client: result.client
        });
    } catch (error: any) {
        console.error('Release brigade error:', error);
        if (error.message === 'Brigade not found') {
            res.status(404).json({ error: error.message });
        } else if (error.message === 'Brigade is not currently busy' || error.message === 'No active client assignment found') {
            res.status(400).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Failed to release brigade' });
        }
    }
};

/**
 * Get all assignments with client and brigade details for reporting
 */
export const getAllAssignments = async (req: Request, res: Response): Promise<void> => {
    try {
        const assignments = await prisma.assignment.findMany({
            include: {
                client: true,
                brigade: true
            },
            orderBy: {
                startDate: 'desc'
            }
        });

        res.json(assignments);
    } catch (error) {
        console.error('Get all assignments error:', error);
        res.status(500).json({ error: 'Failed to fetch assignments' });
    }
};

/**
 * Get material usage for a specific assignment
 * Returns USED and IN (return) transactions for the assignment's brigade and client
 */
export const getAssignmentMaterialUsage = async (req: Request, res: Response): Promise<void> => {
    try {
        const { assignmentId } = req.params;

        // Get the assignment details
        const assignment = await prisma.assignment.findUnique({
            where: { id: assignmentId },
            include: {
                client: true,
                brigade: true
            }
        });

        if (!assignment) {
            res.status(404).json({ error: 'Assignment not found' });
            return;
        }

        // Get material transactions for this assignment
        // Filter by brigadeId, clientId, and types USED or IN
        const transactions = await prisma.inventoryTransaction.findMany({
            where: {
                brigadeId: assignment.brigadeId,
                clientId: assignment.clientId,
                type: {
                    in: ['USED', 'IN']
                }
            },
            include: {
                inventoryItem: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Calculate totals by material
        const materialTotals = transactions.reduce((acc, transaction) => {
            const itemId = transaction.inventoryItemId;
            const itemName = transaction.inventoryItem.name;
            const unit = transaction.inventoryItem.unit;

            if (!acc[itemId]) {
                acc[itemId] = {
                    itemId,
                    itemName,
                    unit,
                    usedQuantity: 0,
                    returnedQuantity: 0,
                    netUsed: 0
                };
            }

            if (transaction.type === 'USED') {
                acc[itemId].usedQuantity += transaction.quantity;
            } else if (transaction.type === 'IN') {
                acc[itemId].returnedQuantity += transaction.quantity;
            }

            acc[itemId].netUsed = acc[itemId].usedQuantity - acc[itemId].returnedQuantity;

            return acc;
        }, {} as Record<string, any>);

        res.json({
            assignment,
            transactions,
            totals: Object.values(materialTotals)
        });
    } catch (error) {
        console.error('Get assignment material usage error:', error);
        res.status(500).json({ error: 'Failed to fetch material usage' });
    }
};
