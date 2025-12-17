import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getAllClients = async (req: Request, res: Response): Promise<void> => {
    try {
        const clients = await prisma.client.findMany({
            include: {
                payments: true,
                assignments: {
                    include: {
                        brigade: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Calculate payment progress for each client
        const clientsWithProgress = clients.map(client => {
            const totalPaid = client.payments.reduce(
                (sum, payment) => sum + Number(payment.amount),
                0
            );
            const totalValue = Number(client.totalProjectValue);
            const paymentProgress = totalValue > 0 ? (totalPaid / totalValue) * 100 : 0;

            return {
                ...client,
                totalPaid,
                remainingAmount: totalValue - totalPaid,
                paymentProgress: Math.min(Math.round(paymentProgress), 100)
            };
        });

        res.json(clientsWithProgress);
    } catch (error) {
        console.error('Get all clients error:', error);
        res.status(500).json({ error: 'Failed to fetch clients' });
    }
};

export const getClientById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        const client = await prisma.client.findUnique({
            where: { id },
            include: {
                payments: {
                    orderBy: {
                        paymentDate: 'desc'
                    }
                },
                assignments: {
                    include: {
                        brigade: true
                    }
                },
                assignedBrigade: true // Include assigned brigade directly
            }
        });

        if (!client) {
            res.status(404).json({ error: 'Client not found' });
            return;
        }

        // Calculate payment progress
        const totalPaid = client.payments.reduce(
            (sum, payment) => sum + Number(payment.amount),
            0
        );
        const totalValue = Number(client.totalProjectValue);
        const paymentProgress = totalValue > 0 ? (totalPaid / totalValue) * 100 : 0;

        res.json({
            ...client,
            totalPaid,
            remainingAmount: totalValue - totalPaid,
            paymentProgress: Math.min(Math.round(paymentProgress), 100)
        });
    } catch (error) {
        console.error('Get client by ID error:', error);
        res.status(500).json({ error: 'Failed to fetch client' });
    }
};

export const createClient = async (req: Request, res: Response): Promise<void> => {
    try {
        const {
            name,
            address,
            phoneNumber,
            installationDate,
            totalProjectValue,
            contractSigned
        } = req.body;

        // Validate required fields
        if (!name || !address || !phoneNumber || !totalProjectValue) {
            res.status(400).json({
                error: 'Name, address, phone number, and total project value are required'
            });
            return;
        }

        const client = await prisma.client.create({
            data: {
                name,
                address,
                phoneNumber,
                installationDate: installationDate ? new Date(installationDate) : null,
                totalProjectValue,
                contractSigned: contractSigned || false,
                status: 'NEW'
            }
        });

        res.status(201).json(client);
    } catch (error) {
        console.error('Create client error:', error);
        res.status(500).json({ error: 'Failed to create client' });
    }
};

export const updateClient = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const {
            name,
            address,
            phoneNumber,
            installationDate,
            totalProjectValue,
            contractSigned,
            status
        } = req.body;

        const client = await prisma.client.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(address && { address }),
                ...(phoneNumber && { phoneNumber }),
                ...(installationDate && { installationDate: new Date(installationDate) }),
                ...(totalProjectValue && { totalProjectValue }),
                ...(contractSigned !== undefined && { contractSigned }),
                ...(status && { status })
            }
        });

        res.json(client);
    } catch (error) {
        console.error('Update client error:', error);
        res.status(500).json({ error: 'Failed to update client' });
    }
};

export const deleteClient = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        await prisma.client.delete({
            where: { id }
        });

        res.json({ message: 'Client deleted successfully' });
    } catch (error) {
        console.error('Delete client error:', error);
        res.status(500).json({ error: 'Failed to delete client' });
    }
};

export const addPayment = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { amount, notes, paymentDate } = req.body;
        const file = req.file; // From multer middleware

        if (!amount || amount <= 0) {
            res.status(400).json({ error: 'Valid payment amount is required' });
            return;
        }

        // Build receipt URL if file was uploaded
        let receiptUrl = null;
        if (file) {
            receiptUrl = `/uploads/receipts/${file.filename}`;
        }

        const payment = await prisma.payment.create({
            data: {
                clientId: id,
                amount,
                paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
                notes: notes || null,
                receiptUrl: receiptUrl
            }
        });

        res.status(201).json(payment);
    } catch (error) {
        console.error('Add payment error:', error);
        res.status(500).json({ error: 'Failed to add payment' });
    }
};

export const getAvailableClients = async (req: Request, res: Response): Promise<void> => {
    try {
        // Fetch clients with status NEW or waiting (no brigade assigned)
        const clients = await prisma.client.findMany({
            where: {
                OR: [
                    { status: 'NEW' },
                    { status: 'NEW', contractSigned: true }
                ],
                assignedBrigadeId: null // Only clients without assigned brigade
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        res.json(clients);
    } catch (error) {
        console.error('Get available clients error:', error);
        res.status(500).json({ error: 'Failed to fetch available clients' });
    }
};

export const updateStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || !['NEW', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
            res.status(400).json({
                error: 'Valid status is required (NEW, IN_PROGRESS, or COMPLETED)'
            });
            return;
        }

        const client = await prisma.client.update({
            where: { id },
            data: { status: status }
        });

        res.json(client);
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ error: 'Failed to update status' });
    }
};
