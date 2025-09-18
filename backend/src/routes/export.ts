import express from 'express';
import prisma from '../utils/database';
import { authenticateToken, requireManager } from '../middleware/auth';
import { generateCSV, generateJSON, generateSummaryCSV, getExportFilename, ExportAssessment, ExportOptions } from '../utils/csvExport';
import { UserRole } from '@prisma/client';

const router = express.Router();

// Export individual user's assessments (CSV or JSON)
router.get('/my-assessments', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const {
      format = 'csv',
      type = 'detailed',
      startDate,
      endDate,
      principles,
      subCategories
    } = req.query;

    // Validate format
    if (!['csv', 'json'].includes(format as string)) {
      return res.status(400).json({
        error: 'Invalid format',
        message: 'Format must be csv or json'
      });
    }

    // Build date filter
    const dateFilter: any = {};
    if (startDate) {
      dateFilter.gte = new Date(startDate as string);
    }
    if (endDate) {
      dateFilter.lte = new Date(endDate as string);
    }

    // Fetch assessments
    const assessments = await prisma.assessment.findMany({
      where: {
        userId,
        ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {})
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        ratings: {
          orderBy: [
            { principle: 'asc' },
            { subCategory: 'asc' }
          ]
        },
        team: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' }
      ]
    }) as ExportAssessment[];

    if (assessments.length === 0) {
      return res.status(404).json({
        error: 'No assessments found',
        message: 'No assessments found for the specified criteria'
      });
    }

    // Prepare export options
    const exportOptions: ExportOptions = {
      format: format as 'csv' | 'json',
      includeUserInfo: true,
      includeTeamInfo: true,
      ...(startDate || endDate ? {
        dateRange: {
          startDate: startDate ? new Date(startDate as string) : new Date(0),
          endDate: endDate ? new Date(endDate as string) : new Date()
        }
      } : {}),
      ...(principles ? { principles: (principles as string).split(',') } : {}),
      ...(subCategories ? { subCategories: (subCategories as string).split(',') } : {})
    };

    // Generate export data
    let exportData: string;
    let contentType: string;
    let filename: string;

    if (format === 'csv') {
      if (type === 'summary') {
        exportData = generateSummaryCSV(assessments);
        filename = getExportFilename('csv', 'summary', 'my_biceps_assessments');
      } else {
        exportData = generateCSV(assessments, exportOptions);
        filename = getExportFilename('csv', 'detailed', 'my_biceps_assessments');
      }
      contentType = 'text/csv';
    } else {
      exportData = generateJSON(assessments, exportOptions);
      filename = getExportFilename('json', type as 'detailed' | 'summary', 'my_biceps_assessments');
      contentType = 'application/json';
    }

    // Set response headers
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(exportData);

  } catch (error) {
    console.error('Error exporting user assessments:', error);
    res.status(500).json({
      error: 'Failed to export assessments',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Export team assessments (Manager/Admin only)
router.get('/team/:teamId', authenticateToken, requireManager, async (req, res) => {
  try {
    const { teamId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;
    const {
      format = 'csv',
      type = 'detailed',
      startDate,
      endDate,
      principles,
      subCategories,
      includeUserInfo = 'true'
    } = req.query;

    // Validate format
    if (!['csv', 'json'].includes(format as string)) {
      return res.status(400).json({
        error: 'Invalid format',
        message: 'Format must be csv or json'
      });
    }

    // Check if user has permission to export this team's data
    const team = await prisma.team.findFirst({
      where: {
        id: teamId,
        OR: [
          { managerId: userId },
          ...(userRole === UserRole.ADMIN ? [{}] : [])
        ]
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found or you do not have permission to export its data'
      });
    }

    const memberIds = team.members.map(member => member.userId);

    if (memberIds.length === 0) {
      return res.status(404).json({
        error: 'No team members',
        message: 'This team has no members'
      });
    }

    // Build date filter
    const dateFilter: any = {};
    if (startDate) {
      dateFilter.gte = new Date(startDate as string);
    }
    if (endDate) {
      dateFilter.lte = new Date(endDate as string);
    }

    // Fetch team assessments
    const assessments = await prisma.assessment.findMany({
      where: {
        userId: { in: memberIds },
        ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {})
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        ratings: {
          orderBy: [
            { principle: 'asc' },
            { subCategory: 'asc' }
          ]
        },
        team: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
        { user: { lastName: 'asc' } }
      ]
    }) as ExportAssessment[];

    if (assessments.length === 0) {
      return res.status(404).json({
        error: 'No assessments found',
        message: 'No assessments found for this team with the specified criteria'
      });
    }

    // Prepare export options
    const exportOptions: ExportOptions = {
      format: format as 'csv' | 'json',
      includeUserInfo: includeUserInfo === 'true',
      includeTeamInfo: true,
      ...(startDate || endDate ? {
        dateRange: {
          startDate: startDate ? new Date(startDate as string) : new Date(0),
          endDate: endDate ? new Date(endDate as string) : new Date()
        }
      } : {}),
      ...(principles ? { principles: (principles as string).split(',') } : {}),
      ...(subCategories ? { subCategories: (subCategories as string).split(',') } : {})
    };

    // Generate export data
    let exportData: string;
    let contentType: string;
    let filename: string;

    if (format === 'csv') {
      if (type === 'summary') {
        exportData = generateSummaryCSV(assessments);
        filename = getExportFilename('csv', 'summary', `team_${team.name.replace(/\s+/g, '_').toLowerCase()}_assessments`);
      } else {
        exportData = generateCSV(assessments, exportOptions);
        filename = getExportFilename('csv', 'detailed', `team_${team.name.replace(/\s+/g, '_').toLowerCase()}_assessments`);
      }
      contentType = 'text/csv';
    } else {
      exportData = generateJSON(assessments, exportOptions);
      filename = getExportFilename('json', type as 'detailed' | 'summary', `team_${team.name.replace(/\s+/g, '_').toLowerCase()}_assessments`);
      contentType = 'application/json';
    }

    // Set response headers
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(exportData);

  } catch (error) {
    console.error('Error exporting team assessments:', error);
    res.status(500).json({
      error: 'Failed to export team assessments',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Export all assessments (Admin only)
router.get('/all-assessments', authenticateToken, async (req, res) => {
  try {
    const userRole = req.user!.role;

    if (userRole !== UserRole.ADMIN) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only administrators can export all assessments'
      });
    }

    const {
      format = 'csv',
      type = 'detailed',
      startDate,
      endDate,
      principles,
      subCategories,
      includeUserInfo = 'true'
    } = req.query;

    // Validate format
    if (!['csv', 'json'].includes(format as string)) {
      return res.status(400).json({
        error: 'Invalid format',
        message: 'Format must be csv or json'
      });
    }

    // Build date filter
    const dateFilter: any = {};
    if (startDate) {
      dateFilter.gte = new Date(startDate as string);
    }
    if (endDate) {
      dateFilter.lte = new Date(endDate as string);
    }

    // Fetch all assessments
    const assessments = await prisma.assessment.findMany({
      where: {
        ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {})
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        },
        ratings: {
          orderBy: [
            { principle: 'asc' },
            { subCategory: 'asc' }
          ]
        },
        team: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
        { user: { lastName: 'asc' } }
      ]
    }) as ExportAssessment[];

    if (assessments.length === 0) {
      return res.status(404).json({
        error: 'No assessments found',
        message: 'No assessments found with the specified criteria'
      });
    }

    // Prepare export options
    const exportOptions: ExportOptions = {
      format: format as 'csv' | 'json',
      includeUserInfo: includeUserInfo === 'true',
      includeTeamInfo: true,
      ...(startDate || endDate ? {
        dateRange: {
          startDate: startDate ? new Date(startDate as string) : new Date(0),
          endDate: endDate ? new Date(endDate as string) : new Date()
        }
      } : {}),
      ...(principles ? { principles: (principles as string).split(',') } : {}),
      ...(subCategories ? { subCategories: (subCategories as string).split(',') } : {})
    };

    // Generate export data
    let exportData: string;
    let contentType: string;
    let filename: string;

    if (format === 'csv') {
      if (type === 'summary') {
        exportData = generateSummaryCSV(assessments);
        filename = getExportFilename('csv', 'summary', 'all_biceps_assessments');
      } else {
        exportData = generateCSV(assessments, exportOptions);
        filename = getExportFilename('csv', 'detailed', 'all_biceps_assessments');
      }
      contentType = 'text/csv';
    } else {
      exportData = generateJSON(assessments, exportOptions);
      filename = getExportFilename('json', type as 'detailed' | 'summary', 'all_biceps_assessments');
      contentType = 'application/json';
    }

    // Set response headers
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(exportData);

  } catch (error) {
    console.error('Error exporting all assessments:', error);
    res.status(500).json({
      error: 'Failed to export all assessments',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get export options/metadata (for frontend forms)
router.get('/options', authenticateToken, async (req, res) => {
  try {
    // Get available principles and sub-categories
    const principles = [
      'BELONGING',
      'IMPROVEMENT', 
      'CHOICE',
      'EQUALITY',
      'PREDICTABILITY',
      'SIGNIFICANCE'
    ];

    const subCategories = [
      'COMMUNITY',
      'COMMUNITY_WELLBEING',
      'CONNECTION',
      'PROGRESS_TOWARDS_PURPOSE',
      'IMPROVING_LIVES_OF_OTHERS',
      'PERSONAL_GROWTH',
      'CHOICE_FLEXIBILITY',
      'AUTONOMY',
      'DECISION_MAKING',
      'ACCESS_TO_RESOURCES',
      'ACCESS_TO_INFORMATION',
      'EQUAL_RECIPROCITY',
      'FAIR_DECISIONS',
      'RESOURCES_CERTAINTY',
      'TIME_CERTAINTY',
      'FUTURE_CHALLENGES',
      'DIRECTION_CONSISTENCY',
      'STATUS',
      'VISIBILITY',
      'RECOGNITION'
    ];

    // Get available date ranges based on user's assessments
    const userId = req.user!.id;
    const userRole = req.user!.role;

    let dateRangeQuery: any = {};
    if (userRole === UserRole.INDIVIDUAL) {
      dateRangeQuery.userId = userId;
    } else if (userRole === UserRole.MANAGER) {
      // Get assessments from teams managed by this user
      const managedTeams = await prisma.team.findMany({
        where: { managerId: userId },
        select: { id: true }
      });
      const teamIds = managedTeams.map(team => team.id);
      
      if (teamIds.length > 0) {
        dateRangeQuery.OR = [
          { userId },
          { teamId: { in: teamIds } }
        ];
      } else {
        dateRangeQuery.userId = userId;
      }
    }
    // Admins can see all assessments, so no filter needed

    const assessmentDateRange = await prisma.assessment.aggregate({
      where: userRole === UserRole.ADMIN ? {} : dateRangeQuery,
      _min: { createdAt: true },
      _max: { createdAt: true }
    });

    res.json({
      formats: ['csv', 'json'],
      types: ['detailed', 'summary'],
      principles,
      subCategories,
      dateRange: {
        earliest: assessmentDateRange._min.createdAt,
        latest: assessmentDateRange._max.createdAt
      },
      permissions: {
        canExportOwn: true,
        canExportTeam: userRole === UserRole.MANAGER || userRole === UserRole.ADMIN,
        canExportAll: userRole === UserRole.ADMIN
      }
    });

  } catch (error) {
    console.error('Error fetching export options:', error);
    res.status(500).json({
      error: 'Failed to fetch export options',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
