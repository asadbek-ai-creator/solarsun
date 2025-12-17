# SolarMaster API Documentation

Base URL: `http://localhost:5000/api`

## Authentication

All endpoints except `/auth/*` require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

### POST /auth/register
Register a new user (admin).

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "securepassword",
  "name": "Admin Name"
}
```

**Response:** `201 Created`
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "email": "admin@example.com",
    "name": "Admin Name",
    "role": "admin",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### POST /auth/login
Login to get JWT token.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "securepassword"
}
```

**Response:** `200 OK`
```json
{
  "message": "Login successful",
  "token": "jwt-token-here",
  "user": {
    "id": "uuid",
    "email": "admin@example.com",
    "name": "Admin Name",
    "role": "admin"
  }
}
```

---

## Dashboard

### GET /dashboard/stats
Get dashboard statistics and overview.

**Response:** `200 OK`
```json
{
  "totalEstimatedIncome": 125000,
  "activeProjects": 8,
  "completedProjects": 15,
  "totalClients": 23,
  "lowStockCount": 3,
  "lowStockItems": [...],
  "brigades": {
    "total": 5,
    "free": 2,
    "busy": 3
  },
  "recentPayments": [...],
  "inventoryHealth": "Warning"
}
```

---

## Clients

### GET /clients
Get all clients with payment information.

**Response:** `200 OK`
```json
[
  {
    "id": "uuid",
    "name": "Client Name",
    "address": "123 Street",
    "phoneNumber": "+1234567890",
    "installationDate": "2024-01-15",
    "status": "IN_PROGRESS",
    "contractSigned": true,
    "totalProjectValue": 15000,
    "totalPaid": 10000,
    "remainingAmount": 5000,
    "paymentProgress": 67,
    "payments": [...],
    "assignments": [...]
  }
]
```

### GET /clients/:id
Get single client by ID.

### POST /clients
Create a new client.

**Request Body:**
```json
{
  "name": "Client Name",
  "address": "123 Street",
  "phoneNumber": "+1234567890",
  "installationDate": "2024-01-15",
  "totalProjectValue": 15000,
  "contractSigned": false
}
```

### PUT /clients/:id
Update client information.

### DELETE /clients/:id
Delete a client.

### POST /clients/:id/payments
Add a payment for a client.

**Request Body:**
```json
{
  "amount": 5000,
  "notes": "First payment"
}
```

### PATCH /clients/:id/status
Update client project status.

**Request Body:**
```json
{
  "status": "IN_PROGRESS"
}
```

---

## Inventory

### GET /inventory
Get all inventory items.

### GET /inventory/low-stock
Get items with low stock levels.

### GET /inventory/:id
Get single inventory item.

### POST /inventory
Create a new inventory item.

**Request Body:**
```json
{
  "name": "Solar Panel 300W",
  "category": "panels",
  "unit": "pcs",
  "quantity": 50,
  "minLevel": 10,
  "maxLevel": 100
}
```

### PUT /inventory/:id
Update inventory item.

### DELETE /inventory/:id
Delete inventory item.

---

## Brigades

### GET /brigades
Get all brigades with their assignments.

### GET /brigades/:id
Get single brigade by ID.

### POST /brigades
Create a new brigade.

**Request Body:**
```json
{
  "name": "Brigade #1",
  "members": 5
}
```

### PUT /brigades/:id
Update brigade information.

### DELETE /brigades/:id
Delete a brigade (only if no active assignments).

### POST /brigades/:id/assign
Assign brigade to a client project.

**Request Body:**
```json
{
  "clientId": "uuid",
  "location": "123 Street",
  "notes": "Solar panel installation"
}
```

### PATCH /brigades/assignments/:assignmentId/complete
Mark an assignment as completed.

---

## Error Responses

All endpoints may return the following error responses:

**400 Bad Request**
```json
{
  "error": "Validation error message"
}
```

**401 Unauthorized**
```json
{
  "error": "Access token required"
}
```

**403 Forbidden**
```json
{
  "error": "Invalid or expired token"
}
```

**404 Not Found**
```json
{
  "error": "Resource not found"
}
```

**500 Internal Server Error**
```json
{
  "error": "Internal server error"
}
```
