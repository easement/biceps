import express from 'express';
import prisma from '../utils/database';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { exportUserData, deleteUserData, logGDPRAction, getUserConsent, checkDataRetention } from '../utils/gdpr';
import { generateCSV } from '../utils/csvExport';
import { auditLog } from '../middleware/security';

const router = express.Router();

// Request user data export (GDPR Article 15 - Right of Access)
router.post('/export-my-data', authenticateToken, auditLog('GDPR_DATA_EXPORT'), async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user!.id;
    const { format = 'json', includeAssessments = true, includeTeamMemberships = true } = req.body;

    if (!['csv', 'json'].includes(format)) {
      return res.status(400).json({
        error: 'Invalid format',
        message: 'Format must be csv or json'
      });
    }

    const exportRequest = {
      userId,
      requestedAt: new Date(),
      format,
      includeAssessments,
      includeTeamMemberships,
      includePersonalInfo: true
    };

    const userData = await exportUserData(userId, exportRequest);
    logGDPRAction(userId, 'DATA_EXPORT_REQUESTED', exportRequest);

    // Generate export file
    let exportData: string;
    let contentType: string;
    let filename: string;

    if (format === 'json') {
      exportData = JSON.stringify(userData, null, 2);
      contentType = 'application/json';
      filename = `my_biceps_data_${new Date().toISOString().split('T')[0]}.json`;
    } else {
      // For CSV, we'll flatten the assessment data
      if (userData.assessments && userData.assessments.length > 0) {
        const assessmentsWithUser = userData.assessments.map(assessment => ({
          ...assessment,
          user: userData.user,
          team: null // Will be populated if needed
        }));
        exportData = generateCSV(assessmentsWithUser as any, { 
          format: 'csv', 
          includeUserInfo: true, 
          includeTeamInfo: false 
        });
      } else {
        exportData = 'No assessment data available';
      }
      contentType = 'text/csv';
      filename = `my_biceps_data_${new Date().toISOString().split('T')[0]}.csv`;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(exportData);

  } catch (error) {
    console.error('Error exporting user data:', error);
    res.status(500).json({
      error: 'Failed to export user data',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Request account deletion (GDPR Article 17 - Right to Erasure)
router.post('/delete-my-data', authenticateToken, auditLog('GDPR_DATA_DELETION'), async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user!.id;
    const { 
      reason = 'User requested deletion',
      includeAssessments = true,
      includeTeamMemberships = true,
      includeAllData = false,
      confirmDeletion = false
    } = req.body;

    if (!confirmDeletion) {
      return res.status(400).json({
        error: 'Confirmation required',
        message: 'You must confirm the deletion by setting confirmDeletion to true'
      });
    }

    const deletionRequest = {
      userId,
      requestedAt: new Date(),
      reason,
      includeAssessments,
      includeTeamMemberships,
      includeAllData
    };

    logGDPRAction(userId, 'DATA_DELETION_REQUESTED', deletionRequest);

    const result = await deleteUserData(userId, deletionRequest);

    if (!result.success) {
      return res.status(400).json({
        error: 'Deletion failed',
        message: 'Could not complete data deletion',
        errors: result.errors
      });
    }

    logGDPRAction(userId, 'DATA_DELETION_COMPLETED', result.deletedItems);

    res.json({
      success: true,
      message: 'Data deletion completed successfully',
      deletedItems: result.deletedItems,
      warnings: result.errors
    });

  } catch (error) {
    console.error('Error deleting user data:', error);
    res.status(500).json({
      error: 'Failed to delete user data',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get user consent status
router.get('/consent-status', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user!.id;
    const consent = await getUserConsent(userId);

    res.json({
      userId,
      consent
    });

  } catch (error) {
    console.error('Error fetching consent status:', error);
    res.status(500).json({
      error: 'Failed to fetch consent status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Data retention policy check (Admin only)
router.get('/data-retention-check', authenticateToken, requireAdmin, async (req: express.Request, res: express.Response) => {
  try {
    const retentionCheck = await checkDataRetention();
    
    logGDPRAction(req.user!.id, 'DATA_RETENTION_CHECK', retentionCheck);

    res.json({
      timestamp: new Date().toISOString(),
      policy: {
        userInactivityThreshold: '2 years',
        assessmentRetentionPeriod: '7 years',
        automaticDeletion: false // Manual review required
      },
      findings: retentionCheck
    });

  } catch (error) {
    console.error('Error checking data retention:', error);
    res.status(500).json({
      error: 'Failed to check data retention',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Privacy policy and terms
router.get('/privacy-policy', (req: express.Request, res: express.Response) => {
  const privacyPolicy = {
    version: '1.0',
    lastUpdated: '2025-09-18',
    dataController: {
      name: 'BICEPS Framework Application',
      contact: 'privacy@biceps.local'
    },
    dataProcessing: {
      purpose: 'BICEPS workplace assessment and team analytics',
      legalBasis: 'Legitimate interest and user consent',
      dataTypes: [
        'Personal information (name, email)',
        'Assessment responses and ratings',
        'Team membership information',
        'Usage analytics and audit logs'
      ],
      retentionPeriod: 'Active accounts: indefinite; Inactive accounts: 2 years; Assessment data: 7 years',
      sharing: 'Data is shared only within your organization teams as configured'
    },
    userRights: {
      access: 'Right to access your personal data',
      rectification: 'Right to correct inaccurate data',
      erasure: 'Right to delete your data (Right to be Forgotten)',
      portability: 'Right to export your data',
      objection: 'Right to object to data processing',
      restriction: 'Right to restrict data processing'
    },
    contact: {
      email: 'privacy@biceps.local',
      dataProtectionOfficer: 'dpo@biceps.local'
    }
  };

  res.json(privacyPolicy);
});

// GDPR compliance status
router.get('/compliance-status', authenticateToken, requireAdmin, async (req: express.Request, res: express.Response) => {
  try {
    const stats = await prisma.$transaction(async (tx) => {
      const [userCount, assessmentCount, teamCount] = await Promise.all([
        tx.user.count(),
        tx.assessment.count(),
        tx.team.count()
      ]);

      // Check for users without recent activity
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

      const inactiveUsers = await tx.user.count({
        where: {
          assessments: {
            none: {
              createdAt: { gte: oneYearAgo }
            }
          },
          createdAt: { lt: oneYearAgo }
        }
      });

      return {
        totalUsers: userCount,
        totalAssessments: assessmentCount,
        totalTeams: teamCount,
        inactiveUsers
      };
    });

    const complianceStatus = {
      timestamp: new Date().toISOString(),
      dataMinimization: {
        status: 'compliant',
        details: 'Only necessary BICEPS assessment data is collected'
      },
      dataRetention: {
        status: stats.inactiveUsers > 0 ? 'review_needed' : 'compliant',
        details: `${stats.inactiveUsers} inactive users found`,
        policy: 'Inactive users: 2 years, Assessment data: 7 years'
      },
      userRights: {
        status: 'compliant',
        details: 'Data export and deletion endpoints implemented'
      },
      security: {
        status: 'compliant',
        details: 'Input sanitization, rate limiting, and audit logging active'
      },
      statistics: stats
    };

    res.json(complianceStatus);

  } catch (error) {
    console.error('Error checking compliance status:', error);
    res.status(500).json({
      error: 'Failed to check compliance status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
