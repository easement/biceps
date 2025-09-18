# BICEPS Framework Web Application

A comprehensive, full-stack web application for tracking and analyzing BICEPS framework assessments with modern UI/UX and robust backend infrastructure.

## 🎯 Overview

The BICEPS Framework Web Application enables individuals and teams to track their progress across the six core BICEPS principles:

- **⚖️ Balance**: Work-life balance and personal well-being
- **🛡️ Integrity**: Ethical behavior and moral principles  
- **💬 Communication**: Effective communication and collaboration
- **⭐ Excellence**: High standards and continuous improvement
- **🔥 Passion**: Enthusiasm and commitment to work
- **🤝 Service**: Helping others and contributing to society

## ✨ Features

### Core Functionality
- 📊 **Monthly BICEPS Assessments** with comprehensive rating scales
- 📈 **Progress Tracking** and analytics over time
- 👥 **Team Management** and collaboration tools
- 📋 **Data Visualization** and reporting
- 🔐 **Role-based Access Control** (Individual/Manager/Admin)
- 🎨 **Modern UI/UX** with dark/light theme support

### Advanced Features
- 🔄 **Database Backup** and monitoring systems
- 📱 **Responsive Design** for mobile, tablet, and desktop
- 🚀 **Real-time Dashboard** with assessment statistics
- 💡 **Guidance System** with educational content
- 🔍 **Assessment History** with filtering and search
- 📊 **Team Analytics** and aggregated insights

## 🛠️ Technology Stack

### Frontend
- **Next.js 15** (React framework) with TypeScript
- **Tailwind CSS** for modern styling
- **Responsive Design** with mobile-first approach
- **Dark/Light Theme** support
- **Component-based Architecture**

### Backend
- **Node.js** with Express.js framework
- **TypeScript** for type safety and better DX
- **PostgreSQL** database with Prisma ORM
- **JWT Authentication** with role-based access
- **Comprehensive API** with full CRUD operations

### Infrastructure
- **Docker & Docker Compose** for containerization
- **Automated Backups** with retention policies
- **Database Monitoring** and health checks
- **Development & Production** environment support

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+** 
- **Docker and Docker Compose**
- **Git**

### Installation

1. **Clone and setup**
   ```bash
   git clone <repository-url>
   cd biceps
   npm run install:all
   ```

2. **Configure environment**
   ```bash
   cp backend/env.example backend/.env
   # Edit backend/.env with your configuration
   ```

3. **Start services**
   ```bash
   # Start database and services
   docker compose up -d
   
   # Run database setup
   cd backend
   npm run db:migrate
   npm run db:seed
   ```

4. **Launch application**
   ```bash
   # From project root - starts both frontend and backend
   npm run dev
   ```

### 🌐 Access Points

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5001
- **Database Admin**: http://localhost:5050 (pgAdmin)
- **API Health**: http://localhost:5001/health

## 📁 Project Structure

```
biceps/
├── 🎨 frontend/              # Next.js frontend application
│   ├── src/
│   │   ├── app/             # Next.js app router pages
│   │   └── components/      # Reusable UI components
│   └── package.json
├── 🔧 backend/               # Node.js/Express backend API
│   ├── src/
│   │   ├── routes/          # API route handlers
│   │   ├── middleware/      # Authentication & validation
│   │   └── utils/           # Database and utilities
│   ├── prisma/              # Database schema and migrations
│   └── scripts/             # Backup and monitoring scripts
├── 🐳 docker-compose.yml     # Docker services configuration
├── 📋 package.json           # Root package.json for monorepo
├── 📚 API_DOCUMENTATION.md   # Complete API documentation
└── 📖 README.md              # This file
```

## 🔧 Development

### Running Services

```bash
# All services (recommended)
npm run dev

# Individual services
npm run dev:frontend    # Frontend only
npm run dev:backend     # Backend only
```

### Database Operations

```bash
cd backend

# Core operations
npm run db:generate     # Generate Prisma client
npm run db:migrate      # Run database migrations
npm run db:seed         # Seed with sample data
npm run db:studio       # Open Prisma Studio GUI

# Backup operations
npm run backup:create   # Create database backup
npm run backup:list     # List available backups
npm run backup:restore  # Restore from backup

# Monitoring
npm run monitor:health  # Database health check
npm run monitor:metrics # Performance metrics
npm run monitor:report  # Comprehensive report
```

## 🔒 Authentication & Authorization

The application supports three user roles:

- **👤 Individual**: Create and manage personal assessments
- **👔 Manager**: Manage teams and view team assessments  
- **⚡ Admin**: Full system access and user management

### Sample Users (from seed data)
- **Admin**: admin@biceps.com / password123
- **Manager**: manager@biceps.com / password123
- **Individual**: user@biceps.com / password123

## 📊 API Overview

### Core Endpoints

| Endpoint | Method | Description |
|----------|---------|-------------|
| `/api/auth/register` | POST | User registration |
| `/api/auth/login` | POST | User authentication |
| `/api/assessments` | GET/POST | Assessment management |
| `/api/teams` | GET/POST | Team operations |
| `/api/guidance` | GET | BICEPS guidance content |
| `/api/monitoring/health` | GET | System health check |

For complete API documentation with examples, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

## 🎨 UI/UX Features

### Modern Interface
- **Clean, Professional Design** with consistent styling
- **Dark/Light Theme Toggle** with system preference detection
- **Responsive Layout** that works on all devices
- **Interactive Components** with hover effects and animations

### User Experience
- **Intuitive Navigation** with sidebar and mobile menu
- **Form Validation** with helpful error messages
- **Loading States** and progress indicators
- **Accessibility Features** with proper contrast and keyboard navigation

### Assessment Experience
- **Guided Assessment Forms** with clear instructions
- **Visual Rating Scales** with color-coded feedback
- **Progress Tracking** with charts and statistics
- **Educational Guidance** integrated throughout the app

## 📈 Monitoring & Backup

### Database Monitoring
- **Health Checks**: Connection status, uptime monitoring
- **Performance Metrics**: Query performance, database size
- **Automated Monitoring**: API endpoints for system status

### Backup System
- **Automated Backups**: Scheduled database backups
- **Retention Policies**: Configurable backup retention
- **Easy Restoration**: Simple backup restoration process

### API Endpoints
```bash
# Monitoring
GET /api/monitoring/health     # System health
GET /api/monitoring/metrics    # Performance data
GET /api/monitoring/report     # Comprehensive report

# Backup Management
POST /api/monitoring/backup/create   # Create backup
GET  /api/monitoring/backup/list     # List backups
POST /api/monitoring/backup/cleanup  # Cleanup old backups
```

## 🚀 Deployment

### Development Environment
- **Local Development**: Next.js dev server + Node.js with nodemon
- **Database**: PostgreSQL via Docker with pgAdmin
- **Hot Reload**: Automatic reloading for both frontend and backend

### Production Ready
- **Containerized**: Full Docker support for easy deployment
- **Environment Configs**: Separate dev/staging/production settings
- **Security**: JWT authentication, input validation, SQL injection protection
- **Scalability**: Designed for horizontal scaling and cloud deployment

## 🎯 Current Status

### ✅ Completed Features (52/100+ tasks)

**Phase 1: Foundation** ✅
- Project setup and monorepo structure
- PostgreSQL database with Prisma ORM
- JWT authentication system
- Docker development environment

**Phase 2: Backend API** ✅  
- Complete BICEPS data model
- Assessment CRUD operations
- Team management system
- User role-based access control

**Phase 3: Frontend Foundation** ✅
- Modern React/Next.js application
- Professional UI with Tailwind CSS
- Responsive design and dark/light themes
- Complete assessment forms and dashboard

### 🔄 Next Steps (Phase 4+)
- Advanced data visualization and charts
- Team analytics and reporting features
- Enhanced guidance system with examples
- AWS deployment and production optimization

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

## 📄 License

This project is licensed under the ISC License - see the LICENSE file for details.

---

**Built with ❤️ for personal and professional development using the BICEPS framework.**