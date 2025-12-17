# SolarMaster - Business Management System

A comprehensive web-based CRM & ERP system for solar energy installation businesses. Manage clients, track payments, monitor inventory, and coordinate installation teams.

## 🌟 Features

### Dashboard
- **Overview Statistics**: Total estimated income, active projects, inventory health
- **Quick Alerts**: Automatic low-stock notifications
- **Exchange Rate Widget**: USD/UZS conversion rates

### Client Management (CRM)
- Complete client database with contact information
- Project status tracking (New, In Progress, Completed)
- Contract management and signing status
- Payment tracking with visual progress bars
- Automatic balance calculations

### Inventory Management
- Stock tracking for panels, inverters, cables, profiles
- Low stock alerts with configurable thresholds
- Product details with units of measurement
- Min/Max level management

### Worker & Brigade Management
- Team status monitoring (Busy/Free)
- Job site location tracking
- Color-coded visual indicators
- Team assignment to client projects

## 🛠️ Technology Stack

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with bcrypt
- **API**: RESTful architecture

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Vanilla CSS with CSS Modules
- **Internationalization**: next-i18next (Karakalpak, Uzbek, Russian)
- **HTTP Client**: Axios

## 📦 Installation

### Prerequisites
- Node.js 18+ installed
- PostgreSQL 14+ installed (or use SQLite for development)
- npm or yarn package manager

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and set your database connection string and JWT secret:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/solarmaster"
JWT_SECRET="your-secret-key-here"
PORT=5000
```

4. Run database migrations:
```bash
npx prisma migrate dev --name init
```

5. (Optional) Seed the database with initial data:
```bash
npx prisma db seed
```

6. Start the development server:
```bash
npm run dev
```

The backend API will be available at `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## 🚀 Usage

1. **First Time Setup**:
   - Access the application at `http://localhost:3000`
   - The default admin credentials will be created during database seeding
   - Login with the admin account

2. **Managing Clients**:
   - Navigate to Clients section
   - Add new clients with project details
   - Mark contract status as signed
   - Update payment progress
   - Change project status (New → In Progress → Completed)

3. **Inventory Management**:
   - Add inventory items with min/max thresholds
   - Monitor stock levels
   - Receive automatic alerts when stock is low
   - Update quantities as items are used

4. **Brigade Management**:
   - Create worker teams/brigades
   - Assign teams to client jobs
   - Track team locations and status
   - Monitor team availability

## 📱 Mobile Support

The application is fully responsive and optimized for mobile devices. All features are accessible on smartphones and tablets.

## 🌐 Language Support

The interface supports three languages:
- **Karakalpak** (default)
- **Uzbek**
- **Russian**

Use the language switcher in the navigation bar to change languages.

## 🔐 Security

- All passwords are hashed using bcrypt
- API routes are protected with JWT authentication
- CORS is configured for secure cross-origin requests
- Input validation on all endpoints

## 📊 Database Schema

The application uses the following main entities:
- **User**: Admin authentication
- **Client**: Customer and project information
- **Payment**: Payment tracking records
- **InventoryItem**: Stock management
- **Brigade**: Worker teams
- **Assignment**: Job assignments

View the full schema in `backend/prisma/schema.prisma`

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Run production server
npx prisma studio    # Open database GUI
```

### Frontend Development
```bash
cd frontend
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Run production server
npm run lint         # Run ESLint
```

## 🚧 Future Enhancements (Phase 2)

- PDF contract generation
- SMS notifications to clients
- Map integration for worker locations
- Real-time updates with WebSockets
- Advanced analytics and reporting
- Mobile PWA support
- Multi-user roles and permissions
- Export data to Excel/CSV

## 📄 License

This project is proprietary software developed for solar installation business management.

## 🤝 Support

For questions or issues, please contact the development team.
