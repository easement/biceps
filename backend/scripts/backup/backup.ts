#!/usr/bin/env ts-node

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const execAsync = promisify(exec);
const prisma = new PrismaClient();

interface BackupConfig {
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
  backupDir: string;
  retentionDays: number;
}

class DatabaseBackup {
  private config: BackupConfig;

  constructor() {
    this.config = {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || '5432',
      database: process.env.DB_NAME || 'biceps_dev',
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      backupDir: process.env.BACKUP_DIR || './backups',
      retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '7')
    };
  }

  async createBackup(): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `biceps_backup_${timestamp}.sql`;
    const backupPath = path.join(this.config.backupDir, backupFileName);

    try {
      // Ensure backup directory exists
      await fs.mkdir(this.config.backupDir, { recursive: true });

      // Create database backup using pg_dump
      const pgDumpCommand = [
        'pg_dump',
        `--host=${this.config.host}`,
        `--port=${this.config.port}`,
        `--username=${this.config.username}`,
        `--dbname=${this.config.database}`,
        '--verbose',
        '--clean',
        '--if-exists',
        '--create',
        '--format=plain',
        `--file=${backupPath}`
      ].join(' ');

      console.log(`🔄 Creating database backup: ${backupFileName}`);
      
      // Set password via environment variable for pg_dump
      const env = { ...process.env, PGPASSWORD: this.config.password };
      
      const { stdout, stderr } = await execAsync(pgDumpCommand, { env });
      
      if (stderr && !stderr.includes('pg_dump: warning')) {
        console.error('❌ Backup failed:', stderr);
        throw new Error(`Backup failed: ${stderr}`);
      }

      // Get file size
      const stats = await fs.stat(backupPath);
      const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

      console.log(`✅ Backup created successfully: ${backupFileName} (${fileSizeMB} MB)`);
      
      // Log backup metadata
      await this.logBackupMetadata(backupFileName, stats.size);
      
      return backupPath;
    } catch (error) {
      console.error('❌ Backup creation failed:', error);
      throw error;
    }
  }

  async restoreBackup(backupPath: string): Promise<void> {
    try {
      console.log(`🔄 Restoring database from: ${backupPath}`);

      // Check if backup file exists
      await fs.access(backupPath);

      // Create restore command
      const psqlCommand = [
        'psql',
        `--host=${this.config.host}`,
        `--port=${this.config.port}`,
        `--username=${this.config.username}`,
        `--dbname=postgres`, // Connect to default database first
        `--file=${backupPath}`
      ].join(' ');

      // Set password via environment variable
      const env = { ...process.env, PGPASSWORD: this.config.password };
      
      const { stdout, stderr } = await execAsync(psqlCommand, { env });
      
      if (stderr && !stderr.includes('psql: warning')) {
        console.error('❌ Restore failed:', stderr);
        throw new Error(`Restore failed: ${stderr}`);
      }

      console.log('✅ Database restored successfully');
    } catch (error) {
      console.error('❌ Restore failed:', error);
      throw error;
    }
  }

  async listBackups(): Promise<string[]> {
    try {
      const files = await fs.readdir(this.config.backupDir);
      const backupFiles = files
        .filter(file => file.startsWith('biceps_backup_') && file.endsWith('.sql'))
        .sort()
        .reverse(); // Most recent first

      return backupFiles;
    } catch (error) {
      console.error('❌ Failed to list backups:', error);
      return [];
    }
  }

  async cleanupOldBackups(): Promise<void> {
    try {
      const backupFiles = await this.listBackups();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

      let deletedCount = 0;
      
      for (const file of backupFiles) {
        const filePath = path.join(this.config.backupDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.mtime < cutoffDate) {
          await fs.unlink(filePath);
          console.log(`🗑️  Deleted old backup: ${file}`);
          deletedCount++;
        }
      }

      if (deletedCount > 0) {
        console.log(`✅ Cleaned up ${deletedCount} old backup(s)`);
      } else {
        console.log('ℹ️  No old backups to clean up');
      }
    } catch (error) {
      console.error('❌ Cleanup failed:', error);
      throw error;
    }
  }

  private async logBackupMetadata(fileName: string, fileSize: number): Promise<void> {
    try {
      const metadata = {
        fileName,
        fileSize,
        timestamp: new Date().toISOString(),
        database: this.config.database,
        host: this.config.host
      };

      const logFile = path.join(this.config.backupDir, 'backup_log.json');
      let logs = [];
      
      try {
        const existingLogs = await fs.readFile(logFile, 'utf-8');
        logs = JSON.parse(existingLogs);
      } catch {
        // File doesn't exist yet, start with empty array
      }

      logs.push(metadata);
      
      // Keep only last 100 entries
      if (logs.length > 100) {
        logs = logs.slice(-100);
      }

      await fs.writeFile(logFile, JSON.stringify(logs, null, 2));
    } catch (error) {
      console.warn('⚠️  Failed to log backup metadata:', error);
    }
  }

  async getBackupStats(): Promise<any> {
    try {
      const backupFiles = await this.listBackups();
      const backupDir = this.config.backupDir;
      
      let totalSize = 0;
      const fileStats = [];

      for (const file of backupFiles) {
        const filePath = path.join(backupDir, file);
        const stats = await fs.stat(filePath);
        totalSize += stats.size;
        fileStats.push({
          fileName: file,
          size: stats.size,
          created: stats.mtime,
          age: Math.floor((Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60 * 24))
        });
      }

      return {
        totalBackups: backupFiles.length,
        totalSizeMB: (totalSize / (1024 * 1024)).toFixed(2),
        oldestBackup: fileStats.length > 0 ? Math.max(...fileStats.map(f => f.age)) : 0,
        newestBackup: fileStats.length > 0 ? Math.min(...fileStats.map(f => f.age)) : 0,
        files: fileStats
      };
    } catch (error) {
      console.error('❌ Failed to get backup stats:', error);
      return null;
    }
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const backup = new DatabaseBackup();

  try {
    switch (command) {
      case 'create':
        await backup.createBackup();
        break;
      
      case 'restore':
        const backupFile = args[1];
        if (!backupFile) {
          console.error('❌ Please specify backup file to restore');
          process.exit(1);
        }
        await backup.restoreBackup(backupFile);
        break;
      
      case 'list':
        const backups = await backup.listBackups();
        console.log('📋 Available backups:');
        backups.forEach(file => console.log(`  - ${file}`));
        break;
      
      case 'cleanup':
        await backup.cleanupOldBackups();
        break;
      
      case 'stats':
        const stats = await backup.getBackupStats();
        if (stats) {
          console.log('📊 Backup Statistics:');
          console.log(`  Total backups: ${stats.totalBackups}`);
          console.log(`  Total size: ${stats.totalSizeMB} MB`);
          console.log(`  Oldest backup: ${stats.oldestBackup} days ago`);
          console.log(`  Newest backup: ${stats.newestBackup} days ago`);
        }
        break;
      
      default:
        console.log('🔄 BICEPS Database Backup Tool');
        console.log('');
        console.log('Usage:');
        console.log('  npm run backup:create    - Create a new backup');
        console.log('  npm run backup:restore   - Restore from backup');
        console.log('  npm run backup:list      - List available backups');
        console.log('  npm run backup:cleanup   - Clean up old backups');
        console.log('  npm run backup:stats     - Show backup statistics');
        break;
    }
  } catch (error) {
    console.error('❌ Operation failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main();
}

export default DatabaseBackup;
