import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Release a brigade from its current assignment
 * Changes brigade status to FREE and updates client status
 */
export const releaseBrigade = async (brigadeId: string) => {
    // Get brigade with current client
    const brigade = await prisma.brigade.findUnique({
        where: { id: brigadeId },
        include: { currentClient: true }
    });

    if (!brigade) {
        throw new Error('Brigade not found');
    }

    if (brigade.status !== 'BUSY') {
        throw new Error('Brigade is not currently busy');
    }

    if (!brigade.currentClient) {
        throw new Error('No active client assignment found');
    }

    // Perform release in a transaction
    const result = await prisma.$transaction(async (tx) => {
        // Update brigade: set status to FREE
        const updatedBrigade = await tx.brigade.update({
            where: { id: brigadeId },
            data: { status: 'FREE' }
        });

        // Update client: clear assignedBrigadeId and set status to COMPLETED or WAITING_PAYMENT
        const updatedClient = await tx.client.update({
            where: { id: brigade.currentClient!.id },
            data: {
                status: 'COMPLETED', // or 'WAITING_PAYMENT' based on payment status
                assignedBrigadeId: null
            }
        });

        // End the active assignment
        await tx.assignment.updateMany({
            where: {
                brigadeId: brigadeId,
                endDate: null
            },
            data: {
                endDate: new Date()
            }
        });

        return { brigade: updatedBrigade, client: updatedClient };
    });

    return result;
};

/**
 * Get brigade by ID with all related data
 */
export const getBrigadeById = async (brigadeId: string) => {
    const brigade = await prisma.brigade.findUnique({
        where: { id: brigadeId },
        include: {
            // Current client (if BUSY)
            currentClient: {
                select: {
                    id: true,
                    name: true,
                    address: true,
                    phoneNumber: true
                }
            },

            // All assignments with client details
            assignments: {
                include: {
                    client: true
                },
                orderBy: {
                    startDate: 'desc'
                }
            },

            // Inventory transactions (materials issued to and used by this brigade)
            inventoryTransactions: {
                where: {
                    type: { in: ['OUT', 'USED'] } // Both OUT and USED transactions
                },
                include: {
                    inventoryItem: true, // Include item details
                    client: true // Include client for USED transactions
                },
                orderBy: {
                    createdAt: 'desc'
                }
            }
        }
    }) as Prisma.BrigadeGetPayload<{
        include: {
            currentClient: {
                select: {
                    id: true;
                    name: true;
                    address: true;
                    phoneNumber: true;
                }
            };
            assignments: {
                include: {
                    client: true;
                };
            };
            inventoryTransactions: {
                include: {
                    inventoryItem: true;
                    client: true;
                };
            };
        }
    }> | null;

    if (!brigade) {
        throw new Error('Brigade not found');
    }

    // Calculate on-hand inventory per item
    // Formula: SUM(OUT) - SUM(USED) grouped by item
    const inventoryMap = new Map<string, {
        item: any,
        quantity: number,
        unit: string,
        issuedDate: Date
    }>();

    for (const tx of brigade.inventoryTransactions) {
        const itemId = tx.inventoryItemId;

        if (!inventoryMap.has(itemId)) {
            inventoryMap.set(itemId, {
                item: tx.inventoryItem,
                quantity: 0,
                unit: tx.inventoryItem.unit,
                issuedDate: tx.createdAt
            });
        }

        const current = inventoryMap.get(itemId)!;

        if (tx.type === 'OUT') {
            current.quantity += tx.quantity;
        } else if (tx.type === 'USED') {
            current.quantity -= tx.quantity;
        }

        // Update issued date to earliest OUT transaction
        if (tx.type === 'OUT' && tx.createdAt < current.issuedDate) {
            current.issuedDate = tx.createdAt;
        }
    }

    // Convert map to array and filter out items with 0 quantity
    const materialLiability = Array.from(inventoryMap.values())
        .filter(item => item.quantity > 0)
        .map(item => ({
            itemId: item.item.id,
            itemName: item.item.name,
            quantity: item.quantity,
            unit: item.unit,
            issuedDate: item.issuedDate
        }));

    return {
        ...brigade,
        materialLiability
    };
};
