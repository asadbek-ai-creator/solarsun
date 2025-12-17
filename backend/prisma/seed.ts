import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seeding...');

    // Clear existing data
    console.log('Clearing existing data...');
    await prisma.inventoryTransaction.deleteMany();
    await prisma.assignment.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.client.deleteMany();
    await prisma.brigade.deleteMany();
    await prisma.inventoryItem.deleteMany();
    await prisma.user.deleteMany();

    // Create admin user
    console.log('Creating admin user...');
    const user = await prisma.user.create({
        data: {
            email: 'admin@solarsun.com',
            // Bul jerde 'admin123' sózin shifrlap jazamız:
            password: await bcrypt.hash('admin123', 10),
            name: 'Admin User',
            role: 'admin'
        }
    });

    // STAGE 1: Create Inventory Items (Cartotheque)
    console.log('Creating inventory items...');
    await prisma.inventoryItem.createMany({
        data: [
            {
                name: 'Jinko Solar Panel 550W',
                category: 'panels',
                unit: 'pcs',
                minLevel: 20,
                maxLevel: 200
            },
            {
                name: 'Huawei Inverter 10kW',
                category: 'inverters',
                unit: 'pcs',
                minLevel: 5,
                maxLevel: 50
            },
            {
                name: 'Solar Cable 4mm',
                category: 'cables',
                unit: 'meters',
                minLevel: 100,
                maxLevel: 1000
            },
            {
                name: 'MC4 Connectors',
                category: 'connectors',
                unit: 'pairs',
                minLevel: 50,
                maxLevel: 500
            },
            {
                name: 'Mounting Rails',
                category: 'mounting',
                unit: 'pcs',
                minLevel: 30,
                maxLevel: 300
            },
            {
                name: 'Battery Storage 10kWh',
                category: 'batteries',
                unit: 'pcs',
                minLevel: 3,
                maxLevel: 30
            }
        ]
    });

    // Get created items
    const items = await prisma.inventoryItem.findMany();

    // STAGE 2: Add Initial Stock (Introduction - IN transactions)
    console.log('Adding initial stock via transactions...');

    // Jinko Solar Panels - Good stock
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[0].id,
            type: 'IN',
            quantity: 150,
            notes: 'Initial shipment from supplier',
            createdBy: user.id
        }
    });

    // Huawei Inverters - Good stock
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[1].id,
            type: 'IN',
            quantity: 25,
            notes: 'Monthly delivery',
            createdBy: user.id
        }
    });

    // Solar Cable - Good stock
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[2].id,
            type: 'IN',
            quantity: 500,
            notes: 'Bulk order',
            createdBy: user.id
        }
    });

    // MC4 Connectors - LOW STOCK (for testing warning)
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[3].id,
            type: 'IN',
            quantity: 40,
            notes: 'Regular supply',
            createdBy: user.id
        }
    });

    // Mounting Rails - LOW STOCK (for testing warning)
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[4].id,
            type: 'IN',
            quantity: 25,
            notes: 'Partial delivery',
            createdBy: user.id
        }
    });

    // Battery Storage - CRITICAL LOW (for testing critical warning)
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[5].id,
            type: 'IN',
            quantity: 2,
            notes: 'Limited stock',
            createdBy: user.id
        }
    });

    // Create brigades
    console.log('Creating brigades...');
    await prisma.brigade.createMany({
        data: [
            {
                name: 'Brigade A',
                leaderName: 'John Smith',
                phoneNumber: '+998901234567',
                positions: '2 Electricians, 1 Helper',
                status: 'FREE',
                members: 3
            },
            {
                name: 'Brigade B',
                leaderName: 'Mike Johnson',
                phoneNumber: '+998901234568',
                positions: '1 Electrician, 2 Helpers',
                status: 'FREE',
                members: 3
            }
        ]
    });

    const brigadesData = await prisma.brigade.findMany();

    // STAGE 3: Issue some stock to brigades (OUT transactions)
    console.log('Issuing stock to brigades...');

    // Brigade A takes panels
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[0].id,
            type: 'OUT',
            quantity: 30,
            brigadeId: brigadesData[0].id,
            notes: `Issued to brigade ${brigadesData[0].name}`,
            createdBy: user.id
        }
    });

    // Brigade B takes cables
    await prisma.inventoryTransaction.create({
        data: {
            inventoryItemId: items[2].id,
            type: 'OUT',
            quantity: 100,
            brigadeId: brigadesData[1].id,
            notes: `Issued to brigade ${brigadesData[1].name}`,
            createdBy: user.id
        }
    });

    // Create clients
    console.log('Creating clients...');
    await prisma.client.createMany({
        data: [
            {
                name: 'Tashkent Solar Project',
                address: 'Yunusabad District, Tashkent',
                phoneNumber: '+998901111111',
                totalProjectValue: 50000000,
                status: 'IN_PROGRESS',
                contractSigned: true
            },
            {
                name: 'Samarkand Residential',
                address: 'Samarkand City Center',
                phoneNumber: '+998902222222',
                totalProjectValue: 30000000,
                status: 'NEW',
                contractSigned: false
            },
            {
                name: 'Test Client (Unassigned)',
                address: 'Debug Street, 404',
                phoneNumber: '+998900000000',
                totalProjectValue: 45000000,
                status: 'NEW',           // Condition 1: Status NEW
                assignedBrigadeId: null, // Condition 2: Foreign Key NULL (Empty)
                contractSigned: true
            }
        ]
    });

    const clients = await prisma.client.findMany();

    // Add payments
    console.log('Adding payments...');
    await prisma.payment.createMany({
        data: [
            {
                clientId: clients[0].id,
                amount: 25000000,
                notes: 'First installment'
            },
            {
                clientId: clients[0].id,
                amount: 10000000,
                notes: 'Second installment'
            }
        ]
    });

    // STAGE 4: Update currentStock for all items based on transactions
    console.log('Calculating and updating current stock...');

    for (const item of items) {
        // Calculate stock from transactions
        const transactions = await prisma.inventoryTransaction.findMany({
            where: { inventoryItemId: item.id }
        });

        const currentStock = transactions.reduce((stock, txn) => {
            return txn.type === 'IN' ? stock + txn.quantity : stock - txn.quantity;
        }, 0);

        // Update the cached currentStock field
        await prisma.inventoryItem.update({
            where: { id: item.id },
            data: { currentStock }
        });

        console.log(`  - ${item.name}: ${currentStock} ${item.unit}`);
    }

    console.log('✅ Seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Users: 1`);
    console.log(`- Inventory Items: ${items.length}`);
    console.log(`- Brigades: ${brigadesData.length}`);
    console.log(`- Clients: ${clients.length}`);
    console.log(`- Transactions: Check inventory for stock levels`);
}

main()
    .catch((e) => {
        console.error('❌ Seeding failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
