import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import prisma from './utils/database';
import monitoringRoutes from './routes/monitoring';
import authRoutes from './routes/auth';
import assessmentRoutes from './routes/assessments';
import teamRoutes from './routes/teams';
import guidanceRoutes from './routes/guidance';
import importRoutes from './routes/import';
import exportRoutes from './routes/export';
import gdprRoutes from './routes/gdpr';
import { generalRateLimit, apiRateLimit, authRateLimit, sanitizeInput, securityHeaders, preventSQLInjection } from './middleware/security';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Security middleware (applied first)
app.use(securityHeaders);
app.use(generalRateLimit);
app.use(sanitizeInput);
app.use(preventSQLInjection);

// Standard middleware
app.use(helmet({
  contentSecurityPolicy: false, // We set our own CSP in securityHeaders
  crossOriginEmbedderPolicy: false // Allow embedding for development
}));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400 // 24 hours
}));
app.use(morgan('combined'));
app.use(express.json({ 
  limit: '10mb',
  type: ['application/json', 'text/plain']
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb',
  parameterLimit: 1000
}));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    
    res.status(200).json({ 
      status: 'OK', 
      message: 'BICEPS API is running',
      database: 'Connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      message: 'BICEPS API is running but database connection failed',
      database: 'Disconnected',
      timestamp: new Date().toISOString()
    });
  }
});

// API routes will be added here
app.get('/api', (req, res) => {
  res.json({ message: 'BICEPS API v1.0' });
});

// Test database endpoint
app.get('/api/test-db', async (req, res) => {
  try {
    const userCount = await prisma.user.count();
    const teamCount = await prisma.team.count();
    const assessmentCount = await prisma.assessment.count();
    
    res.json({
      message: 'Database connection successful',
      data: {
        users: userCount,
        teams: teamCount,
        assessments: assessmentCount
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Database query failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Authentication routes (with stricter rate limiting)
app.use('/api/auth', authRateLimit, authRoutes);

// API routes (with API rate limiting)
app.use('/api/assessments', apiRateLimit, assessmentRoutes);
app.use('/api/teams', apiRateLimit, teamRoutes);
app.use('/api/guidance', apiRateLimit, guidanceRoutes);
app.use('/api/monitoring', apiRateLimit, monitoringRoutes);
app.use('/api/import', apiRateLimit, importRoutes);
app.use('/api/export', apiRateLimit, exportRoutes);
app.use('/api/gdpr', apiRateLimit, gdprRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler - must be last
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`🚀 BICEPS API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
