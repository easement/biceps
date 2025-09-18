# BICEPS Web Application - Deployment Guide

## 🚀 Overview

This guide provides comprehensive instructions for deploying the BICEPS Framework Web Application in both development and production environments.

## 📋 Prerequisites

### System Requirements
- **Node.js**: v18.0.0 or higher
- **npm**: v8.0.0 or higher
- **Docker**: v20.0.0 or higher (for database)
- **PostgreSQL**: v15.0 or higher
- **Git**: Latest version

### Development Tools (Optional)
- **pgAdmin**: Database management GUI
- **Postman**: API testing
- **VS Code**: Recommended IDE with extensions:
  - Prisma
  - TypeScript
  - ESLint
  - Prettier

---

## 🏠 Local Development Setup

### Step 1: Clone and Install Dependencies

```bash
# Clone the repository
git clone <repository-url>
cd biceps

# Install all dependencies (root, frontend, backend)
npm run install:all

# Alternative: Install individually
npm install
cd frontend && npm install
cd ../backend && npm install
```

### Step 2: Environment Configuration

1. **Backend Environment Variables**
```bash
cd backend
cp env.example .env

# Edit .env with your settings:
# PORT=5001
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=biceps
# DB_USER=biceps_user
# DB_PASSWORD=biceps_password
# DATABASE_URL="postgresql://biceps_user:biceps_password@localhost:5432/biceps"
# JWT_SECRET=your-super-secret-jwt-key-here
# JWT_EXPIRES_IN=7d
# FRONTEND_URL=http://localhost:3000
```

2. **Frontend Environment Variables** (Optional)
```bash
cd frontend
# Create .env.local if needed
echo "NEXT_PUBLIC_API_BASE_URL=http://localhost:5001" > .env.local
```

### Step 3: Database Setup

1. **Start PostgreSQL with Docker**
```bash
# From project root
docker compose up -d

# Verify containers are running
docker compose ps
```

2. **Initialize Database Schema**
```bash
cd backend

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed database with sample data
npm run db:seed
```

3. **Verify Database Connection**
```bash
# Test database connection
curl http://localhost:5001/api/test-db

# Access pgAdmin (optional)
# Open http://localhost:8080
# Email: admin@biceps.local
# Password: admin123
```

### Step 4: Start Development Servers

```bash
# Option 1: Start both servers simultaneously
npm run dev

# Option 2: Start servers individually
npm run dev:backend   # Backend on http://localhost:5001
npm run dev:frontend  # Frontend on http://localhost:3000
```

### Step 5: Verify Installation

1. **Frontend**: Navigate to http://localhost:3000
2. **Backend API**: Test http://localhost:5001/health
3. **Database**: Check http://localhost:5001/api/test-db

**Sample Login Credentials:**
- Admin: `admin@biceps.local` / `admin123`
- Manager: `manager@biceps.local` / `admin123`
- Individual: `user@biceps.local` / `admin123`

---

## 🧪 Testing

### Run Tests
```bash
# Run all tests
npm run test

# Backend tests only
npm run test:backend

# Frontend tests only
npm run test:frontend

# With coverage reports
npm run test:coverage
```

### Test Results Expected
- **Backend**: 19+ tests passing (Auth, Utils, Security)
- **Frontend**: 5+ tests passing (Components, UI)
- **Coverage**: >80% code coverage target

---

## 🏭 Production Deployment

### Option 1: AWS Deployment (Recommended)

#### Prerequisites
- AWS CLI configured
- AWS account with appropriate permissions
- Domain name (optional)

#### Infrastructure Setup

1. **Database (RDS PostgreSQL)**
```bash
# Create RDS instance
aws rds create-db-instance \
  --db-instance-identifier biceps-prod-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --engine-version 15.4 \
  --allocated-storage 20 \
  --db-name biceps \
  --master-username biceps_admin \
  --master-user-password YOUR_SECURE_PASSWORD \
  --vpc-security-group-ids sg-xxxxxxxxx \
  --backup-retention-period 7 \
  --storage-encrypted
```

2. **Backend (EC2 + Application Load Balancer)**
```bash
# Create EC2 instance (Amazon Linux 2)
# Install Node.js, PM2, and dependencies
sudo yum update -y
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
sudo npm install -g pm2

# Deploy backend code
git clone <repository-url> /opt/biceps
cd /opt/biceps/backend
npm install --production
npm run build

# Configure environment
sudo cp env.example .env
sudo nano .env  # Update with production values

# Start with PM2
pm2 start dist/index.js --name biceps-api
pm2 startup
pm2 save
```

3. **Frontend (S3 + CloudFront)**
```bash
# Build for production
cd frontend
npm run build
npm run export  # If using static export

# Deploy to S3
aws s3 sync out/ s3://your-biceps-bucket/ --delete

# Create CloudFront distribution
aws cloudfront create-distribution \
  --distribution-config file://cloudfront-config.json
```

#### Environment Variables (Production)
```bash
# Backend (.env)
NODE_ENV=production
PORT=5001
DATABASE_URL=postgresql://biceps_admin:password@your-rds-endpoint:5432/biceps
JWT_SECRET=your-super-secure-production-jwt-secret
JWT_EXPIRES_IN=7d
FRONTEND_URL=https://your-domain.com

# Frontend (.env.local)
NEXT_PUBLIC_API_BASE_URL=https://api.your-domain.com
```

### Option 2: Docker Deployment

#### Build Docker Images
```bash
# Backend Dockerfile
cd backend
docker build -t biceps-backend .

# Frontend Dockerfile
cd frontend
docker build -t biceps-frontend .
```

#### Production Docker Compose
```yaml
# docker-compose.prod.yml
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: biceps
      POSTGRES_USER: biceps_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backups:/backups
    restart: unless-stopped

  backend:
    image: biceps-backend
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://biceps_user:${DB_PASSWORD}@postgres:5432/biceps
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      - postgres
    restart: unless-stopped

  frontend:
    image: biceps-frontend
    environment:
      NEXT_PUBLIC_API_BASE_URL: http://backend:5001
    depends_on:
      - backend
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
```

#### Deploy with Docker
```bash
# Set environment variables
export DB_PASSWORD=your-secure-db-password
export JWT_SECRET=your-super-secure-jwt-secret

# Deploy
docker-compose -f docker-compose.prod.yml up -d

# Initialize database
docker-compose -f docker-compose.prod.yml exec backend npm run db:migrate
docker-compose -f docker-compose.prod.yml exec backend npm run db:seed
```

### Option 3: Platform-as-a-Service (Vercel + Railway)

#### Frontend (Vercel)
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy frontend
cd frontend
vercel --prod

# Configure environment variables in Vercel dashboard:
# NEXT_PUBLIC_API_BASE_URL=https://your-backend-url.railway.app
```

#### Backend (Railway)
```bash
# Install Railway CLI
npm install -g @railway/cli

# Deploy backend
cd backend
railway login
railway init
railway up

# Configure environment variables in Railway dashboard
```

---

## 🔧 Configuration

### Database Configuration

#### Production Database Settings
```sql
-- Recommended PostgreSQL settings for production
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET log_statement = 'all';
ALTER SYSTEM SET log_duration = on;
ALTER SYSTEM SET log_min_duration_statement = 1000;  -- Log slow queries
SELECT pg_reload_conf();
```

#### Database Backup Strategy
```bash
# Automated daily backups
crontab -e
# Add: 0 2 * * * /opt/biceps/backend/scripts/backup/backup.sh create

# Manual backup
docker exec biceps_postgres pg_dump -U biceps_user biceps > backup_$(date +%Y%m%d).sql
```

### Security Configuration

#### SSL/TLS Setup (Nginx)
```nginx
# nginx.conf
server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    
    # Frontend
    location / {
        proxy_pass http://frontend:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # Backend API
    location /api/ {
        proxy_pass http://backend:5001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

#### Environment Security
```bash
# Production environment variables should be:
# - Stored in secure secret management (AWS Secrets Manager, etc.)
# - Never committed to version control
# - Rotated regularly
# - Access-controlled

# Example secure JWT secret generation
openssl rand -base64 64
```

---

## 📊 Monitoring & Maintenance

### Health Checks
```bash
# API Health Check
curl https://your-domain.com/health

# Database Health Check
curl https://your-domain.com/api/monitoring/health

# Application Metrics
curl https://your-domain.com/api/monitoring/metrics
```

### Log Management
```bash
# View application logs
pm2 logs biceps-api

# View database logs
docker logs biceps_postgres

# View Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Backup Management
```bash
# Create manual backup
npm run backup:create

# List available backups
npm run backup:list

# Restore from backup
npm run backup:restore <backup-filename>

# Cleanup old backups
npm run backup:cleanup
```

---

## 🔐 Security Checklist

### Pre-Production Security Review

- [ ] **Environment Variables**
  - [ ] All secrets stored securely (not in code)
  - [ ] Strong JWT secret (64+ characters)
  - [ ] Database credentials secured
  - [ ] API keys rotated

- [ ] **Database Security**
  - [ ] Database user has minimal required permissions
  - [ ] Connection uses SSL/TLS
  - [ ] Regular backups configured
  - [ ] Access restricted to application servers only

- [ ] **Application Security**
  - [ ] HTTPS enforced (no HTTP in production)
  - [ ] Security headers configured
  - [ ] Rate limiting enabled
  - [ ] Input validation active
  - [ ] CORS properly configured

- [ ] **GDPR Compliance**
  - [ ] Privacy policy published
  - [ ] Data export functionality tested
  - [ ] Data deletion functionality tested
  - [ ] Audit logging enabled
  - [ ] Consent management active

---

## 🚨 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check database status
docker compose ps

# Check database logs
docker compose logs postgres

# Reset database (development only)
docker compose down -v
docker compose up -d
cd backend && npm run db:migrate && npm run db:seed
```

#### API Connection Issues
```bash
# Check backend logs
pm2 logs biceps-api

# Check backend status
curl http://localhost:5001/health

# Restart backend
pm2 restart biceps-api
```

#### Frontend Build Issues
```bash
# Clear Next.js cache
cd frontend
rm -rf .next
npm run build

# Check for TypeScript errors
npm run lint
```

### Performance Optimization

#### Database Optimization
```sql
-- Add indexes for common queries
CREATE INDEX CONCURRENTLY idx_assessments_user_date ON assessments(userId, year, month);
CREATE INDEX CONCURRENTLY idx_ratings_assessment ON biceps_ratings(assessmentId);
CREATE INDEX CONCURRENTLY idx_team_memberships_user ON team_memberships(userId);

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM assessments WHERE userId = 'user-id';
```

#### Application Optimization
```bash
# Frontend optimization
cd frontend
npm run build  # Optimized production build
npm run start  # Production server

# Backend optimization
cd backend
npm run build  # TypeScript compilation
NODE_ENV=production npm start
```

---

## 📈 Scaling Considerations

### Horizontal Scaling

#### Backend Scaling
- **Load Balancer**: Use ALB/ELB to distribute traffic
- **Multiple Instances**: Run multiple backend instances
- **Session Management**: JWT tokens are stateless (scales naturally)
- **Database Connection Pooling**: Configure Prisma connection pooling

#### Frontend Scaling
- **CDN**: Use CloudFront or similar for static assets
- **Edge Deployment**: Deploy to multiple regions
- **Caching**: Implement Redis for API response caching

#### Database Scaling
- **Read Replicas**: For read-heavy workloads
- **Connection Pooling**: Use PgBouncer for connection management
- **Partitioning**: Partition large tables by date/user

### Monitoring & Alerting

#### Application Monitoring
```bash
# Set up monitoring endpoints
curl https://your-domain.com/api/monitoring/health
curl https://your-domain.com/api/monitoring/metrics

# Log aggregation (ELK Stack, CloudWatch, etc.)
# Error tracking (Sentry, Rollbar, etc.)
# Performance monitoring (New Relic, Datadog, etc.)
```

#### Database Monitoring
```sql
-- Monitor database performance
SELECT * FROM pg_stat_database WHERE datname = 'biceps';
SELECT * FROM pg_stat_user_tables;

-- Monitor slow queries (if pg_stat_statements enabled)
SELECT query, mean_time, calls FROM pg_stat_statements 
ORDER BY mean_time DESC LIMIT 10;
```

---

## 🔄 CI/CD Pipeline

### GitHub Actions Example

```yaml
# .github/workflows/deploy.yml
name: Deploy BICEPS Application

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm run install:all
      
      - name: Run tests
        run: npm run test
      
      - name: Build applications
        run: npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to production
        run: |
          # Your deployment commands here
          echo "Deploying to production..."
```

### Deployment Checklist

- [ ] **Pre-Deployment**
  - [ ] All tests passing
  - [ ] Code reviewed and approved
  - [ ] Environment variables configured
  - [ ] Database migrations ready
  - [ ] Backup created

- [ ] **Deployment**
  - [ ] Backend deployed and healthy
  - [ ] Database migrations applied
  - [ ] Frontend deployed and accessible
  - [ ] SSL certificates configured
  - [ ] DNS records updated

- [ ] **Post-Deployment**
  - [ ] Health checks passing
  - [ ] User authentication working
  - [ ] Core features functional
  - [ ] Performance monitoring active
  - [ ] Backup systems operational

---

## 📚 Additional Resources

### API Documentation
- **Swagger/OpenAPI**: Available at `/api/docs` (if configured)
- **API Documentation**: See `API_DOCUMENTATION.md`
- **Postman Collection**: Import from `postman_collection.json`

### Database Schema
- **Prisma Studio**: `npm run db:studio` (development)
- **Schema Documentation**: See `backend/prisma/schema.prisma`
- **ERD**: Generate with `npx prisma generate --data-proxy`

### Security Resources
- **OWASP Top 10**: Security best practices implemented
- **GDPR Compliance**: See `/privacy` page in application
- **Security Headers**: Configured in `backend/src/middleware/security.ts`

### Performance Resources
- **Lighthouse Reports**: Run on deployed frontend
- **Database Performance**: Use `npm run monitor:metrics`
- **Load Testing**: Consider using Artillery or k6

---

## 🆘 Support & Maintenance

### Regular Maintenance Tasks

#### Daily
- [ ] Check application health endpoints
- [ ] Monitor error logs
- [ ] Verify backup completion

#### Weekly
- [ ] Review security logs
- [ ] Check database performance metrics
- [ ] Update dependencies (if needed)

#### Monthly
- [ ] Security audit
- [ ] Performance review
- [ ] Backup restore test
- [ ] GDPR compliance review

### Emergency Procedures

#### Application Down
1. Check health endpoints
2. Review application logs
3. Verify database connectivity
4. Restart services if needed
5. Escalate to development team

#### Data Recovery
1. Stop application
2. Identify backup to restore
3. Restore database from backup
4. Verify data integrity
5. Restart application
6. Notify users of any data loss

### Contact Information
- **Technical Support**: tech-support@your-company.com
- **Security Issues**: security@your-company.com
- **GDPR/Privacy**: privacy@your-company.com

---

## 📝 Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-09-18 | Initial production release |
| | | - Complete BICEPS framework implementation |
| | | - Full security and GDPR compliance |
| | | - Comprehensive testing suite |
| | | - Production deployment ready |

---

*Last Updated: September 18, 2025*
*Next Review: October 18, 2025*
