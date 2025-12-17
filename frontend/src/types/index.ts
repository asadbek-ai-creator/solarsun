export type ProjectStatus = 'NEW' | 'IN_PROGRESS' | 'COMPLETED';
export type BrigadeStatus = 'FREE' | 'BUSY';

export interface User {
    id: string;
    email: string;
    name: string;
    role: string;
}

export interface Client {
    id: string;
    name: string;
    address: string;
    phoneNumber: string;
    installationDate?: Date | string | null;
    status: ProjectStatus;
    contractSigned: boolean;
    systemSize?: number;
    totalProjectValue: number | string;
    totalPaid?: number;
    remainingAmount?: number;
    paymentProgress?: number;
    payments?: Payment[];
    assignments?: Assignment[];
    assignedBrigadeId?: string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface Payment {
    id: string;
    clientId: string;
    amount: number;
    paymentDate: Date | string;
    notes?: string | null;
    receiptUrl?: string | null;
    createdAt: Date | string;
    client?: Client;
}

export interface InventoryItem {
    id: string;
    name: string;
    category: string;
    unit: string;
    currentStock: number;
    minLevel: number;
    maxLevel: number;
    isLowStock: boolean;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface Brigade {
    id: string;
    name: string;
    leaderName?: string;
    phoneNumber?: string;
    positions?: string;
    status: BrigadeStatus;
    members: number;
    currentClient?: {
        id: string;
        name: string;
        address: string;
        phoneNumber: string;
    };
    assignments?: Assignment[];
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface Assignment {
    id: string;
    brigadeId: string;
    clientId: string;
    location?: string | null;
    startDate: Date | string;
    endDate?: Date | string | null;
    notes?: string | null;
    brigade?: Brigade;
    client?: Client;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface DashboardStats {
    totalEstimatedIncome: number;
    activeProjects: number;
    completedProjects: number;
    totalClients: number;
    lowStockCount: number;
    lowStockItems: InventoryItem[];
    brigades: {
        total: number;
        free: number;
        busy: number;
    };
    recentPayments: Array<{
        id: string;
        amount: number;
        clientName: string;
        paymentDate: Date | string;
    }>;
    inventoryHealth: 'Good' | 'Warning' | 'Critical';
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    message: string;
    token: string;
    user: User;
}

export interface RegisterRequest {
    email: string;
    password: string;
    name: string;
}
