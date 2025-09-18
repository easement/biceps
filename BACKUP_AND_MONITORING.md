# BICEPS Database Backup & Monitoring Guide

This document provides comprehensive information about the database backup and monitoring systems implemented for the BICEPS webapp.

## 🔄 Database Backup System

### Overview
The BICEPS application includes a robust backup system that supports both manual and automated database backups using PostgreSQL's `pg_dump` utility.

### Features
- **Automated Backups**: Daily backups at 2 AM via Docker cron
- **Manual Backups**: On-demand backup creation
- **Backup Management**: List, restore, and cleanup old backups
- **Retention Policy**: Configurable retention period (default: 7 days)
- **Backup Metadata**: Detailed logging of backup operations

### Backup Commands

#### Manual Backup Operations
```bash
# Create a new backup
npm run backup:create

# List available backups
npm run backup:list

# Get backup statistics
npm run backup:stats

# Clean up old backups
npm run backup:cleanup

# Restore from backup (requires backup file path)
npm run backup:restore <backup-file>
```

#### Docker-based Backup
```bash
# Create backup using Docker
docker exec biceps-postgres pg_dump -U postgres -d biceps_dev --clean --if-exists --create > backups/manual_backup_$(date +%Y%m%d_%H%M%S).sql

# Restore backup using Docker
docker exec -i biceps-postgres psql -U postgres -d postgres < backups/backup_file.sql
```

### Automated Backup Configuration

The automated backup system runs in a Docker container with the following configuration:

- **Schedule**: Daily at 2:00 AM
- **Retention**: 7 days (configurable)
- **Location**: `./backend/backups/`
- **Format**: Plain SQL with clean/if-exists flags

### Backup File Structure
```
backend/backups/
├── biceps_backup_2025-09-16T22-03-17-770Z.sql
├── manual_backup_20250916_180321.sql
└── backup_log.json
```

### Environment Variables
```bash
# Backup configuration
BACKUP_DIR=./backups
BACKUP_RETENTION_DAYS=7
DB_HOST=localhost
DB_PORT=5432
DB_NAME=biceps_dev
DB_USER=postgres
DB_PASSWORD=password
```

## 📊 Database Monitoring System

### Overview
The monitoring system provides real-time insights into database performance, health, and usage statistics.

### Features
- **Health Checks**: Automated database health monitoring
- **Performance Metrics**: Connection counts, database size, query performance
- **Data Statistics**: User, team, assessment, and rating counts
- **API Endpoints**: RESTful endpoints for monitoring data
- **Alerting**: Configurable thresholds for warnings and critical issues

### Monitoring Commands

#### Simple Monitoring (Recommended)
```bash
# Check database health
npm run monitor:simple:health

# Get database metrics
npm run monitor:simple:metrics

# Generate performance report
npm run monitor:simple:report
```

#### Advanced Monitoring
```bash
# Get detailed metrics (requires PostgreSQL extensions)
npm run monitor:metrics

# Check health status
npm run monitor:health

# Generate comprehensive report
npm run monitor:report

# List slow queries
npm run monitor:slow-queries
```

### API Endpoints

#### Health Monitoring
```bash
# Database health check
GET /api/monitoring/health
Response: {"status": "healthy", "issues": ["All systems operational"]}

# Database metrics
GET /api/monitoring/metrics
Response: {"connectionCount": 5, "databaseSize": "7941 kB", ...}

# Performance report
GET /api/monitoring/report
Response: Plain text performance report
```

#### Backup Management
```bash
# Backup status
GET /api/monitoring/backup/status
Response: {"stats": {...}, "recentBackups": [...]}

# Create backup
POST /api/monitoring/backup/create
Response: {"message": "Backup created successfully", "backupPath": "..."}

# List backups
GET /api/monitoring/backup/list
Response: {"backups": [...], "count": 1}

# Cleanup old backups
POST /api/monitoring/backup/cleanup
Response: {"message": "Old backups cleaned up successfully"}
```

### Monitoring Metrics

#### Database Health Indicators
- **Connection Count**: Number of active database connections
- **Database Size**: Total size of the database
- **Table Count**: Number of tables in the database
- **Uptime**: Database server uptime
- **Cache Hit Ratio**: Buffer cache hit percentage (when available)

#### Data Statistics
- **Users**: Total number of user accounts
- **Teams**: Number of teams/organizations
- **Assessments**: Number of monthly assessments
- **BICEPS Ratings**: Total number of individual ratings

#### Performance Thresholds
- **Warning**: Connection count > 50, Cache hit ratio < 90%
- **Critical**: Database connection failure, Error rate > 5%

### Health Status Levels
- **HEALTHY**: All systems operational
- **WARNING**: Minor issues detected, monitoring recommended
- **CRITICAL**: Serious issues requiring immediate attention

## 🚀 Production Considerations

### Backup Strategy for Production
1. **Daily Automated Backups**: Set up cron jobs for regular backups
2. **Off-site Storage**: Store backups in cloud storage (AWS S3, Google Cloud)
3. **Backup Testing**: Regularly test backup restoration procedures
4. **Monitoring**: Set up alerts for backup failures
5. **Retention Policy**: Implement longer retention for production data

### Monitoring for Production
1. **Real-time Monitoring**: Set up continuous monitoring dashboards
2. **Alerting**: Configure alerts for critical issues
3. **Performance Baselines**: Establish performance baselines
4. **Capacity Planning**: Monitor growth trends and plan accordingly
5. **Security Monitoring**: Monitor for unusual access patterns

### Security Considerations
- **Backup Encryption**: Encrypt backups for sensitive data
- **Access Control**: Restrict backup and monitoring access
- **Audit Logging**: Log all backup and monitoring activities
- **Network Security**: Secure backup and monitoring endpoints

## 🔧 Troubleshooting

### Common Issues

#### Backup Failures
```bash
# Check PostgreSQL connection
docker exec biceps-postgres pg_isready -U postgres

# Verify database exists
docker exec biceps-postgres psql -U postgres -l

# Check disk space
df -h
```

#### Monitoring Issues
```bash
# Test database connection
npm run monitor:simple:health

# Check Prisma connection
npm run db:studio

# Verify environment variables
cat backend/.env
```

### Log Files
- **Backup Logs**: `backend/backups/backup_log.json`
- **Application Logs**: Check Docker container logs
- **Database Logs**: PostgreSQL logs in Docker container

## 📈 Performance Optimization

### Database Optimization
1. **Indexing**: Monitor index usage and add missing indexes
2. **Query Optimization**: Identify and optimize slow queries
3. **Connection Pooling**: Implement connection pooling for high traffic
4. **Caching**: Add application-level caching for frequently accessed data

### Monitoring Optimization
1. **Metrics Collection**: Collect only necessary metrics to reduce overhead
2. **Sampling**: Use sampling for high-frequency metrics
3. **Data Retention**: Implement data retention policies for monitoring data
4. **Alert Tuning**: Fine-tune alert thresholds to reduce false positives

## 📚 Additional Resources

- [PostgreSQL Backup Documentation](https://www.postgresql.org/docs/current/backup.html)
- [Prisma Monitoring Guide](https://www.prisma.io/docs/concepts/components/prisma-client/observability-and-logging)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Node.js Performance Monitoring](https://nodejs.org/en/docs/guides/simple-profiling/)

---

*Last Updated: September 16, 2025*
*Version: 1.0*
