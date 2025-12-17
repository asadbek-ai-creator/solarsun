import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Data Migration Script: Convert existing inventory quantities to transactions
 * 
 * This script:
 * 1. Finds all inventory items in the old schema (with quantity field)
 * 2. Creates InventoryTransaction records (type: IN) for each item with existing stock
 * 3. Preserves the historical quantity as an initial import transaction
 */
async function migrateInventoryData() {
    try {
        console.log('Starting inventory data migration...');

        // Note: This assumes the old 'quantity' field still exists in the database
        // If migration already removed it, this script won't be needed

        const items = await prisma.$queryRaw<any[]>`
            SELECT id, name, quantity 
            FROM InventoryItem 
            WHERE 1=1
        `;

        console.log(`Found ${items?.length || 0} inventory items to migrate`);

        if (!items || items.length === 0) {
            console.log('No items to migrate');
            return;
        }

        let migratedCount = 0;

        for (const item of items) {
            if (item.quantity && item.quantity > 0) {
                // Create an IN transaction for the existing quantity
                await prisma.inventoryTransaction.create({
                    data: {
                        inventoryItemId: item.id,
                        type: 'IN',
                        quantity: item.quantity,
                        notes: `Initial stock from system migration (${new Date().toISOString()})`,
                        createdBy: 'SYSTEM_MIGRATION'
                    }
                });

                migratedCount++;
                console.log(`✓ Migrated: ${item.name} - ${item.quantity} units`);
            }
        }

        console.log(`\n✓ Migration complete! Created ${migratedCount} transaction records`);

    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

// Run the migration
migrateInventoryData()
    .then(() => {
        console.log('\n✓ Data migration successful!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ Data migration failed:', error);
        process.exit(1);
    });
