import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
    try {
        // Get all clients with payments
        const clients = await prisma.client.findMany({
            include: {
                payments: true
            }
        });

        // Calculate total estimated income
        const totalEstimatedIncome = clients.reduce(
            (sum, client) => sum + Number(client.totalProjectValue),
            0
        );

        // Count active projects (NEW or IN_PROGRESS)
        const activeProjects = clients.filter(
            client => client.status === 'NEW' || client.status === 'IN_PROGRESS'
        ).length;

        // Get low stock items
        const allInventoryItems = await prisma.inventoryItem.findMany();
        const lowStockItems = allInventoryItems.filter(
            item => item.currentStock <= item.minLevel
        );

        // Get brigades with active assignments
        const brigades = await prisma.brigade.findMany({
            include: {
                assignments: {
                    where: {
                        endDate: null
                    }
                }
            }
        });

        const freeBrigades = brigades.filter(b => b.status === 'FREE').length;
        const busyBrigades = brigades.filter(b => b.status === 'BUSY').length;

        // Recent activities (last 5 payments)
        const recentPayments = await prisma.payment.findMany({
            include: {
                client: true
            },
            orderBy: {
                paymentDate: 'desc'
            },
            take: 5
        });

        res.json({
            totalEstimatedIncome,
            activeProjects,
            completedProjects: clients.filter(c => c.status === 'COMPLETED').length,
            totalClients: clients.length,
            lowStockCount: lowStockItems.length,
            lowStockItems: lowStockItems.map(item => ({
                id: item.id,
                name: item.name,
                currentStock: item.currentStock,
                minLevel: item.minLevel,
                category: item.category,
                unit: item.unit
            })),
            brigades: {
                total: brigades.length,
                free: freeBrigades,
                busy: busyBrigades
            },
            recentPayments: recentPayments.map(payment => ({
                id: payment.id,
                amount: Number(payment.amount),
                clientName: payment.client.name,
                paymentDate: payment.paymentDate
            })),
            inventoryHealth: lowStockItems.length === 0 ? 'Good' :
                lowStockItems.length <= 3 ? 'Warning' : 'Critical'
        });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
    }
};
