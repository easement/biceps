#!/usr/bin/env ts-node

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface SimpleMetrics {
  connectionCount: number;
  databaseSize: string;
  tableCount: number;
  userCount: number;
  teamCount: number;
  assessmentCount: number;
  ratingCount: number;
  uptime: string;
}

class SimpleDatabaseMonitor {
  async getMetrics(): Promise<SimpleMetrics> {
    try {
      const [
        connectionStats,
        databaseSize,
        tableCount,
        userCount,
        teamCount,
        assessmentCount,
        ratingCount,
        uptime
      ] = await Promise.all([
        this.getConnectionStats(),
        this.getDatabaseSize(),
        this.getTableCount(),
        prisma.user.count(),
        prisma.team.count(),
        prisma.assessment.count(),
        prisma.bicepsRating.count(),
        this.getUptime()
      ]);

      return {
        connectionCount: connectionStats.connectionCount,
        databaseSize,
        tableCount,
        userCount,
        teamCount,
        assessmentCount,
        ratingCount,
        uptime
      };
    } catch (error) {
      console.error('❌ Failed to get metrics:', error);
      throw error;
    }
  }

  private async getConnectionStats(): Promise<{ connectionCount: number }> {
    try {
      const result = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT count(*) as count FROM pg_stat_activity WHERE datname = current_database()
      `;
      return { connectionCount: Number(result[0].count) };
    } catch (error) {
      console.error('❌ Failed to get connection stats:', error);
      return { connectionCount: 0 };
    }
  }

  private async getDatabaseSize(): Promise<string> {
    try {
      const result = await prisma.$queryRaw<Array<{ size: string }>>`
        SELECT pg_size_pretty(pg_database_size(current_database())) as size
      `;
      return result[0].size;
    } catch (error) {
      console.error('❌ Failed to get database size:', error);
      return 'Unknown';
    }
  }

  private async getTableCount(): Promise<number> {
    try {
      const result = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT count(*) as count FROM information_schema.tables 
        WHERE table_schema = 'public'
      `;
      return Number(result[0].count);
    } catch (error) {
      console.error('❌ Failed to get table count:', error);
      return 0;
    }
  }

  private async getUptime(): Promise<string> {
    try {
      const result = await prisma.$queryRaw<Array<{ uptime: string }>>`
        SELECT pg_postmaster_start_time()::text as uptime
      `;
      return result[0].uptime;
    } catch (error) {
      console.error('❌ Failed to get uptime:', error);
      return 'Unknown';
    }
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'warning' | 'critical'; issues: string[] }> {
    const issues: string[] = [];
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';

    try {
      // Test database connection
      await prisma.$queryRaw`SELECT 1`;

      // Get basic metrics
      const metrics = await this.getMetrics();

      // Check connection count
      if (metrics.connectionCount > 50) {
        issues.push(`High connection count: ${metrics.connectionCount}`);
        status = 'warning';
      }

      // Check if we have data
      if (metrics.userCount === 0) {
        issues.push('No users found in database');
        status = 'warning';
      }

      if (issues.length === 0) {
        issues.push('All systems operational');
      }

    } catch (error) {
      issues.push(`Database connection failed: ${error}`);
      status = 'critical';
    }

    return { status, issues };
  }

  async generateReport(): Promise<string> {
    const metrics = await this.getMetrics();
    const health = await this.healthCheck();

    const report = `
📊 BICEPS Database Performance Report
Generated: ${new Date().toISOString()}

🔍 Health Status: ${health.status.toUpperCase()}
${health.issues.map(issue => `  - ${issue}`).join('\n')}

💾 Database Information:
  - Size: ${metrics.databaseSize}
  - Tables: ${metrics.tableCount}
  - Uptime: ${metrics.uptime}
  - Active Connections: ${metrics.connectionCount}

📋 Data Statistics:
  - Users: ${metrics.userCount}
  - Teams: ${metrics.teamCount}
  - Assessments: ${metrics.assessmentCount}
  - BICEPS Ratings: ${metrics.ratingCount}

✅ Database is operational and accessible
`;

    return report;
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const monitor = new SimpleDatabaseMonitor();

  try {
    switch (command) {
      case 'metrics':
        const metrics = await monitor.getMetrics();
        console.log('📊 Database Metrics:');
        console.log(JSON.stringify(metrics, null, 2));
        break;
      
      case 'health':
        const health = await monitor.healthCheck();
        console.log(`🔍 Health Status: ${health.status.toUpperCase()}`);
        health.issues.forEach(issue => console.log(`  - ${issue}`));
        break;
      
      case 'report':
        const report = await monitor.generateReport();
        console.log(report);
        break;
      
      default:
        console.log('📊 BICEPS Simple Database Monitor');
        console.log('');
        console.log('Usage:');
        console.log('  npm run monitor:simple:metrics  - Get database metrics');
        console.log('  npm run monitor:simple:health   - Check database health');
        console.log('  npm run monitor:simple:report   - Generate performance report');
        break;
    }
  } catch (error) {
    console.error('❌ Monitoring operation failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main();
}

export default SimpleDatabaseMonitor;
