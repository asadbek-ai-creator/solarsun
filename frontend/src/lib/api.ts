import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
    Client,
    InventoryItem,
    Brigade,
    Payment,
    Assignment,
    DashboardStats,
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    ProjectStatus
} from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

class ApiClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'Content-Type': 'application/json',
            },
        });

        // Add token to requests if available
        this.client.interceptors.request.use((config) => {
            if (typeof window !== 'undefined') {
                const token = localStorage.getItem('token');
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
            }
            return config;
        });

        // Handle errors globally
        this.client.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => {
                if (error.response?.status === 401) {
                    // Token expired or invalid
                    if (typeof window !== 'undefined') {
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                        window.location.href = '/';
                    }
                }
                return Promise.reject(error);
            }
        );
    }

    // Auth
    async login(data: LoginRequest): Promise<LoginResponse> {
        const response = await this.client.post<LoginResponse>('/auth/login', data);
        return response.data;
    }

    async register(data: RegisterRequest): Promise<{ message: string; user: any }> {
        const response = await this.client.post('/auth/register', data);
        return response.data;
    }

    // Dashboard
    async getDashboardStats(): Promise<DashboardStats> {
        const response = await this.client.get<DashboardStats>('/dashboard/stats');
        return response.data;
    }

    // Clients
    async getAllClients(): Promise<Client[]> {
        const response = await this.client.get<Client[]>('/clients');
        return response.data;
    }

    async getClientById(id: string): Promise<Client> {
        const response = await this.client.get<Client>(`/clients/${id}`);
        return response.data;
    }

    async createClient(data: Partial<Client>): Promise<Client> {
        const response = await this.client.post<Client>('/clients', data);
        return response.data;
    }

    async updateClient(id: string, data: Partial<Client>): Promise<Client> {
        const response = await this.client.put<Client>(`/clients/${id}`, data);
        return response.data;
    }

    async deleteClient(id: string): Promise<{ message: string }> {
        const response = await this.client.delete(`/clients/${id}`);
        return response.data;
    }

    async addPayment(clientId: string, data: FormData | { amount: number; notes?: string | null; paymentDate?: string }): Promise<Payment> {
        const config = data instanceof FormData ? {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        } : {};

        const response = await this.client.post<Payment>(`/clients/${clientId}/payments`, data, config);
        return response.data;
    }

    async updateClientStatus(id: string, status: ProjectStatus): Promise<Client> {
        const response = await this.client.patch<Client>(`/clients/${id}/status`, { status });
        return response.data;
    }

    async getAvailableClients(): Promise<Client[]> {
        const response = await this.client.get<Client[]>('/clients/available');
        return response.data;
    }

    // Inventory
    async getAllInventoryItems(): Promise<InventoryItem[]> {
        const response = await this.client.get<InventoryItem[]>('/inventory');
        return response.data;
    }

    async getInventoryItemById(id: string): Promise<InventoryItem> {
        const response = await this.client.get<InventoryItem>(`/inventory/${id}`);
        return response.data;
    }

    async createInventoryItem(data: Partial<InventoryItem>): Promise<InventoryItem> {
        const response = await this.client.post<InventoryItem>('/inventory', data);
        return response.data;
    }

    async updateInventoryItem(id: string, data: Partial<InventoryItem>): Promise<InventoryItem> {
        const response = await this.client.put<InventoryItem>(`/inventory/${id}`, data);
        return response.data;
    }

    async deleteInventoryItem(id: string): Promise<{ message: string }> {
        const response = await this.client.delete(`/inventory/${id}`);
        return response.data;
    }

    async getLowStockItems(): Promise<InventoryItem[]> {
        const response = await this.client.get<InventoryItem[]>('/inventory/low-stock');
        return response.data;
    }

    // STAGE 2: Add stock to warehouse (IN transaction)
    async addStockToWarehouse(itemId: string, quantity: number, notes?: string): Promise<any> {
        const response = await this.client.post(`/inventory/${itemId}/add`, {
            quantity,
            notes
        });
        return response.data;
    }

    // STAGE 3: Issue stock to brigade (OUT transaction)
    async issueStockToBrigade(itemId: string, brigadeId: string, quantity: number): Promise<any> {
        const response = await this.client.post(`/inventory/${itemId}/issue`, {
            brigadeId,
            quantity
        });
        return response.data;
    }

    // STAGE 4: Get transaction history (Audit)
    async getInventoryTransactions(itemId: string): Promise<any[]> {
        const response = await this.client.get(`/inventory/${itemId}/transactions`);
        return response.data;
    }

    // Get current calculated stock
    async getCurrentStock(itemId: string): Promise<{ stock: number }> {
        const response = await this.client.get(`/inventory/${itemId}/stock`);
        return response.data;
    }

    // Brigades
    async getAllBrigades(): Promise<Brigade[]> {
        const response = await this.client.get<Brigade[]>('/brigades');
        return response.data;
    }

    async getBrigadeById(id: string): Promise<Brigade> {
        const response = await this.client.get<Brigade>(`/brigades/${id}`);
        return response.data;
    }

    async createBrigade(data: Partial<Brigade>): Promise<Brigade> {
        const response = await this.client.post<Brigade>('/brigades', data);
        return response.data;
    }

    async updateBrigade(id: string, data: Partial<Brigade>): Promise<Brigade> {
        const response = await this.client.put<Brigade>(`/brigades/${id}`, data);
        return response.data;
    }

    async deleteBrigade(id: string): Promise<{ message: string }> {
        const response = await this.client.delete(`/brigades/${id}`);
        return response.data;
    }

    async assignBrigade(
        brigadeId: string,
        clientId: string,
        location?: string,
        notes?: string
    ): Promise<Assignment> {
        const response = await this.client.post<Assignment>(`/brigades/${brigadeId}/assign`, {
            clientId,
            location,
            notes,
        });
        return response.data;
    }

    async completeAssignment(assignmentId: string): Promise<{ message: string }> {
        const response = await this.client.patch(`/brigades/assignments/${assignmentId}/complete`);
        return response.data;
    }

    // Brigade Assignment (New)
    async assignBrigadeToProject(brigadeId: string, projectId: string): Promise<any> {
        const response = await this.client.post('/brigades/assign-to-project', {
            brigadeId,
            projectId
        });
        return response.data;
    }

    async releaseBrigade(brigadeId: string): Promise<{ message: string; brigade: Brigade; client: Client }> {
        const response = await this.client.patch(`/brigades/${brigadeId}/release`);
        return response.data;
    }

    // Material Usage Reporting
    async reportMaterialUsage(data: {
        brigadeId: string;
        itemId: string;
        quantity: number;
        clientId: string;
        usageDate?: string;
        notes?: string;
    }): Promise<any> {
        const response = await this.client.post('/inventory/report-usage', data);
        return response.data;
    }

    // Assignment Reports
    async getAllAssignments(): Promise<Assignment[]> {
        const response = await this.client.get<Assignment[]>('/brigades/assignments/all');
        return response.data;
    }

    async getAssignmentMaterialUsage(assignmentId: string): Promise<{
        assignment: Assignment;
        transactions: any[];
        totals: Array<{
            itemId: string;
            itemName: string;
            unit: string;
            usedQuantity: number;
            returnedQuantity: number;
            netUsed: number;
        }>;
    }> {
        const response = await this.client.get(`/brigades/assignments/${assignmentId}/material-usage`);
        return response.data;
    }
}

export const api = new ApiClient();
