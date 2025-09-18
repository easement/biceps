#!/usr/bin/env ts-node

import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const prisma = new PrismaClient();

interface DatabaseMetrics {
  connectionCount: number;
  activeConnections: number;
  databaseSize: string;
  tableSizes: Array<{ table: string; size: string; rows: number }>;
  slowQueries: Array<{ query: string; duration: number }>;
  indexUsage: Array<{ table: string; index: string; usage: number }>;
  cacheHitRatio: number;
  uptime: string;
  lastBackup?: string;
}

interface PerformanceMetrics {
  responseTime: number;
  queryCount: number;
  errorCount: number;
  memoryUsage: number;
  cpuUsage: number;
  timestamp: Date;
}

class DatabaseMonitor {
  private metrics: PerformanceMetrics[] = [];
  private maxMetricsHistory = 100;

  async getDatabaseMetrics(): Promise<DatabaseMetrics> {
    try {
      const [
        connectionStats,
        databaseSize,
        tableSizes,
        indexUsage,
        cacheStats,
        slowQueries
      ] = await Promise.all([
        this.getConnectionStats(),
        this.getDatabaseSize(),
        this.getTableSizes(),
        this.getIndexUsage(),
        this.getCacheStats(),
        this.getSlowQueries()
      ]);

      return {
        ...connectionStats,
        databaseSize,
        tableSizes,
        indexUsage,
        cacheHitRatio: cacheStats.cacheHitRatio,
        uptime: cacheStats.uptime,
        slowQueries
      };
    } catch (error) {
      console.error('❌ Failed to get database metrics:', error);
      throw error;
    }
  }

  private async getConnectionStats(): Promise<{ connectionCount: number; activeConnections: number }> {
    try {
      const result = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT count(*) as count FROM pg_stat_activity WHERE datname = current_database()
      `;
      
      const activeResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT count(*) as count FROM pg_stat_activity 
        WHERE datname = current_database() AND state = 'active'
      `;

      return {
        connectionCount: Number(result[0].count),
        activeConnections: Number(activeResult[0].count)
      };
    } catch (error) {
      console.error('❌ Failed to get connection stats:', error);
      return { connectionCount: 0, activeConnections: 0 };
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

  private async getTableSizes(): Promise<Array<{ table: string; size: string; rows: number }>> {
    try {
      const result = await prisma.$queryRaw<Array<{ 
        table_name: string; 
        size: string; 
        row_count: bigint 
      }>>`
        SELECT 
          schemaname||'.'||tablename as table_name,
          pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
          n_tup_ins - n_tup_del as row_count
        FROM pg_stat_user_tables 
        WHERE schemaname = 'public'
        ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
        LIMIT 10
      `;

      return result.map(row => ({
        table: row.table_name,
        size: row.size,
        rows: Number(row.row_count)
      }));
    } catch (error) {
      console.error('❌ Failed to get table sizes:', error);
      return [];
    }
  }

  private async getIndexUsage(): Promise<Array<{ table: string; index: string; usage: number }>> {
    try {
      const result = await prisma.$queryRaw<Array<{ 
        table_name: string; 
        index_name: string; 
        idx_scan: bigint 
      }>>`
        SELECT 
          schemaname||'.'||tablename as table_name,
          indexrelname as index_name,
          idx_scan
        FROM pg_stat_user_indexes 
        WHERE schemaname = 'public'
        ORDER BY idx_scan DESC
        LIMIT 10
      `;

      return result.map(row => ({
        table: row.table_name,
        index: row.index_name,
        usage: Number(row.idx_scan)
      }));
    } catch (error) {
      console.error('❌ Failed to get index usage:', error);
      return [];
    }
  }

  private async getCacheStats(): Promise<{ cacheHitRatio: number; uptime: string }> {
    try {
      const result = await prisma.$queryRaw<Array<{ 
        hit_ratio: number; 
        uptime: string 
      }>>`
        SELECT 
          round(100.0 * sum(blks_hit) / (sum(blks_hit) + sum(blks_read)), 2) as hit_ratio,
          pg_postmaster_start_time()::text as uptime
        FROM pg_stat_database 
        WHERE datname = current_database()
      `;

      return {
        cacheHitRatio: result[0]?.hit_ratio || 0,
        uptime: result[0]?.uptime || 'Unknown'
      };
    } catch (error) {
      console.error('❌ Failed to get cache stats:', error);
      return { cacheHitRatio: 0, uptime: 'Unknown' };
    }
  }

  async getSlowQueries(): Promise<Array<{ query: string; duration: number }>> {
    try {
      const result = await prisma.$queryRaw<Array<{ 
        query: string; 
        mean_time: number 
      }>>`
        SELECT 
          query,
          round(mean_time::numeric, 2) as mean_time
        FROM pg_stat_statements 
        WHERE mean_time > 1000
        ORDER BY mean_time DESC
        LIMIT 10
      `;

      return result.map(row => ({
        query: row.query.substring(0, 100) + (row.query.length > 100 ? '...' : ''),
        duration: row.mean_time
      }));
    } catch (error) {
      console.error('❌ Failed to get slow queries:', error);
      return [];
    }
  }

  async recordPerformanceMetric(metric: Omit<PerformanceMetrics, 'timestamp'>): Promise<void> {
    const fullMetric: PerformanceMetrics = {
      ...metric,
      timestamp: new Date()
    };

    this.metrics.push(fullMetric);

    // Keep only the most recent metrics
    if (this.metrics.length > this.maxMetricsHistory) {
      this.metrics = this.metrics.slice(-this.maxMetricsHistory);
    }
  }

  getPerformanceHistory(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  getAverageResponseTime(): number {
    if (this.metrics.length === 0) return 0;
    
    const total = this.metrics.reduce((sum, metric) => sum + metric.responseTime, 0);
    return total / this.metrics.length;
  }

  getErrorRate(): number {
    if (this.metrics.length === 0) return 0;
    
    const totalQueries = this.metrics.reduce((sum, metric) => sum + metric.queryCount, 0);
    const totalErrors = this.metrics.reduce((sum, metric) => sum + metric.errorCount, 0);
    
    return totalQueries > 0 ? (totalErrors / totalQueries) * 100 : 0;
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'warning' | 'critical'; issues: string[] }> {
    const issues: string[] = [];
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';

    try {
      // Test database connection
      await prisma.$queryRaw`SELECT 1`;

      // Get current metrics
      const metrics = await this.getDatabaseMetrics();

      // Check connection count
      if (metrics.connectionCount > 80) {
        issues.push(`High connection count: ${metrics.connectionCount}`);
        status = 'warning';
      }

      // Check cache hit ratio
      if (metrics.cacheHitRatio < 90) {
        issues.push(`Low cache hit ratio: ${metrics.cacheHitRatio}%`);
        status = 'warning';
      }

      // Check for slow queries
      const slowQueries = await this.getSlowQueries();
      if (slowQueries.length > 0) {
        issues.push(`${slowQueries.length} slow queries detected`);
        status = 'warning';
      }

      // Check error rate
      const errorRate = this.getErrorRate();
      if (errorRate > 5) {
        issues.push(`High error rate: ${errorRate.toFixed(2)}%`);
        status = 'critical';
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
    const metrics = await this.getDatabaseMetrics();
    const health = await this.healthCheck();
    const avgResponseTime = this.getAverageResponseTime();
    const errorRate = this.getErrorRate();

    const report = `
📊 BICEPS Database Performance Report
Generated: ${new Date().toISOString()}

🔍 Health Status: ${health.status.toUpperCase()}
${health.issues.map(issue => `  - ${issue}`).join('\n')}

📈 Performance Metrics:
  - Average Response Time: ${avgResponseTime.toFixed(2)}ms
  - Error Rate: ${errorRate.toFixed(2)}%
  - Cache Hit Ratio: ${metrics.cacheHitRatio}%
  - Active Connections: ${metrics.activeConnections}/${metrics.connectionCount}

💾 Database Information:
  - Size: ${metrics.databaseSize}
  - Uptime: ${metrics.uptime}

📋 Top Tables by Size:
${metrics.tableSizes.slice(0, 5).map(table => 
  `  - ${table.table}: ${table.size} (${table.rows} rows)`
).join('\n')}

🔍 Top Index Usage:
${metrics.indexUsage.slice(0, 5).map(index => 
  `  - ${index.table}.${index.index}: ${index.usage} scans`
).join('\n')}

⚠️  Slow Queries:
${metrics.slowQueries.length > 0 ? 
  metrics.slowQueries.slice(0, 3).map(query => 
    `  - ${query.query} (${query.duration}ms)`
  ).join('\n') : 
  '  - No slow queries detected'
}
`;

    return report;
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const monitor = new DatabaseMonitor();

  try {
    switch (command) {
      case 'metrics':
        const metrics = await monitor.getDatabaseMetrics();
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
      
      case 'slow-queries':
        const slowQueries = await monitor.getSlowQueries();
        console.log('⚠️  Slow Queries:');
        slowQueries.forEach(query => 
          console.log(`  - ${query.query} (${query.duration}ms)`)
        );
        break;
      
      default:
        console.log('📊 BICEPS Database Monitor');
        console.log('');
        console.log('Usage:');
        console.log('  npm run monitor:metrics      - Get database metrics');
        console.log('  npm run monitor:health       - Check database health');
        console.log('  npm run monitor:report       - Generate performance report');
        console.log('  npm run monitor:slow-queries - List slow queries');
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

export default DatabaseMonitor;
