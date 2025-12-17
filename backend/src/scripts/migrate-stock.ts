import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Migration script to populate currentStock field from transaction history
 * Run this once after adding the currentStock field to the schema
 */
async function migrateStock() {
    console.log('Starting stock migration...');

    try {
        const items = await prisma.inventoryItem.findMany({
            include: {
                transactions: true
            }
        });

        console.log(`Found ${items.length} inventory items to migrate`);

        for (const item of items) {
            // Calculate stock from transaction history
            let stock = 0;
            for (const tx of item.transactions) {
                if (tx.type === 'IN') {
                    stock += tx.quantity;
                } else if (tx.type === 'OUT') {
                    stock -= tx.quantity;
                }
            }

            // Update currentStock field
            await prisma.inventoryItem.update({
                where: { id: item.id },
                data: { currentStock: stock }
            });

            console.log(`✓ ${item.name}: currentStock set to ${stock}`);
        }

        console.log('\n✅ Migration completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

// Run the migration
migrateStock()
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
