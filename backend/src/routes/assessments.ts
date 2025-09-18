import express from 'express';
import prisma from '../utils/database';
import { authenticateToken } from '../middleware/auth';
import { calculateAlignment } from '../utils/alignment';
import { validateAssessment, handleValidationErrors, auditLog } from '../middleware/security';

const router = express.Router();

// Get all assessments for the authenticated user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { year, month } = req.query;

    const whereClause: any = { userId };
    
    if (year) {
      whereClause.year = parseInt(year as string);
    }
    
    if (month) {
      whereClause.month = parseInt(month as string);
    }

    const assessments = await prisma.assessment.findMany({
      where: whereClause,
      include: {
        ratings: {
          orderBy: { principle: 'asc' }
        }
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' }
      ]
    });

    res.json({
      assessments,
      count: assessments.length
    });
  } catch (error) {
    console.error('Error fetching assessments:', error);
    res.status(500).json({
      error: 'Failed to fetch assessments',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a specific assessment by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const assessment = await prisma.assessment.findFirst({
      where: {
        id,
        userId
      },
      include: {
        ratings: {
          orderBy: { principle: 'asc' }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!assessment) {
      return res.status(404).json({
        error: 'Assessment not found',
        message: 'Assessment not found or you do not have permission to view it'
      });
    }

    res.json({ assessment });
  } catch (error) {
    console.error('Error fetching assessment:', error);
    res.status(500).json({
      error: 'Failed to fetch assessment',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create a new assessment
router.post('/', authenticateToken, validateAssessment, handleValidationErrors, auditLog('ASSESSMENT_CREATE'), async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user!.id;
    const { month, year, teamId, ratings } = req.body;

    // Validate required fields
    if (!month || !year || !ratings) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Month, year, and ratings are required'
      });
    }

    // Validate month (1-12)
    if (month < 1 || month > 12) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Month must be between 1 and 12'
      });
    }

    // Validate year
    const currentYear = new Date().getFullYear();
    if (year < 2020 || year > currentYear + 1) {
      return res.status(400).json({
        error: 'Validation error',
        message: `Year must be between 2020 and ${currentYear + 1}`
      });
    }

    // Check if assessment already exists for this user/month/year
    const existingAssessment = await prisma.assessment.findUnique({
      where: {
        userId_month_year: {
          userId,
          month,
          year
        }
      }
    });

    if (existingAssessment) {
      return res.status(409).json({
        error: 'Assessment exists',
        message: 'Assessment already exists for this month and year',
        existingAssessmentId: existingAssessment.id,
        suggestion: 'You can edit your existing assessment instead'
      });
    }

    // Validate team access if teamId is provided
    if (teamId) {
      const teamMembership = await prisma.teamMembership.findFirst({
        where: {
          userId,
          teamId
        }
      });

      if (!teamMembership) {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You are not a member of this team'
        });
      }
    }

    // Validate ratings structure for authentic BICEPS model
    const validPrinciples = ['BELONGING', 'IMPROVEMENT', 'CHOICE', 'EQUALITY', 'PREDICTABILITY', 'SIGNIFICANCE'];
    const validSubCategories = [
      'COMMUNITY', 'COMMUNITY_WELLBEING', 'CONNECTION',
      'PROGRESS_TOWARDS_PURPOSE', 'IMPROVING_LIVES_OF_OTHERS', 'PERSONAL_GROWTH',
      'CHOICE_FLEXIBILITY', 'AUTONOMY', 'DECISION_MAKING',
      'ACCESS_TO_RESOURCES', 'ACCESS_TO_INFORMATION', 'EQUAL_RECIPROCITY', 'FAIR_DECISIONS',
      'RESOURCES_CERTAINTY', 'TIME_CERTAINTY', 'FUTURE_CHALLENGES', 'DIRECTION_CONSISTENCY',
      'STATUS', 'VISIBILITY', 'RECOGNITION'
    ];
    const validLevels = ['LOW', 'MEDIUM', 'HIGH'];

    if (!Array.isArray(ratings) || ratings.length !== 20) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Ratings must be an array with exactly 20 items (all BICEPS sub-categories)'
      });
    }

    for (const rating of ratings) {
      if (!validPrinciples.includes(rating.principle)) {
        return res.status(400).json({
          error: 'Validation error',
          message: `Invalid principle: ${rating.principle}`
        });
      }

      if (!validSubCategories.includes(rating.subCategory)) {
        return res.status(400).json({
          error: 'Validation error',
          message: `Invalid sub-category: ${rating.subCategory}`
        });
      }

      if (!validLevels.includes(rating.currentRating) || 
          !validLevels.includes(rating.importance)) {
        return res.status(400).json({
          error: 'Validation error',
          message: 'Current rating and importance must be LOW, MEDIUM, or HIGH'
        });
      }
    }

    // Create assessment with ratings
    const assessment = await prisma.assessment.create({
      data: {
        userId,
        month,
        year,
        teamId: teamId || null,
        ratings: {
          create: ratings.map((rating: any) => ({
            principle: rating.principle,
            subCategory: rating.subCategory,
            currentRating: rating.currentRating,
            importance: rating.importance,
            alignment: calculateAlignment(rating.currentRating, rating.importance),
            improvementIdeas: rating.improvementIdeas || null
          }))
        }
      },
      include: {
        ratings: {
          orderBy: { principle: 'asc' }
        }
      }
    });

    res.status(201).json({
      message: 'Assessment created successfully',
      assessment
    });
  } catch (error) {
    console.error('Error creating assessment:', error);
    res.status(500).json({
      error: 'Failed to create assessment',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update an existing assessment
router.put('/:id', authenticateToken, validateAssessment, handleValidationErrors, auditLog('ASSESSMENT_UPDATE'), async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const { ratings } = req.body;

    // Check if assessment exists and user has permission
    const existingAssessment = await prisma.assessment.findFirst({
      where: {
        id,
        userId
      }
    });

    if (!existingAssessment) {
      return res.status(404).json({
        error: 'Assessment not found',
        message: 'Assessment not found or you do not have permission to edit it'
      });
    }

    // Validate ratings if provided
    if (ratings) {
      const validPrinciples = ['BELONGING', 'IMPROVEMENT', 'CHOICE', 'EQUALITY', 'PREDICTABILITY', 'SIGNIFICANCE'];
      const validSubCategories = [
        'COMMUNITY', 'COMMUNITY_WELLBEING', 'CONNECTION',
        'PROGRESS_TOWARDS_PURPOSE', 'IMPROVING_LIVES_OF_OTHERS', 'PERSONAL_GROWTH',
        'CHOICE_FLEXIBILITY', 'AUTONOMY', 'DECISION_MAKING',
        'ACCESS_TO_RESOURCES', 'ACCESS_TO_INFORMATION', 'EQUAL_RECIPROCITY', 'FAIR_DECISIONS',
        'RESOURCES_CERTAINTY', 'TIME_CERTAINTY', 'FUTURE_CHALLENGES', 'DIRECTION_CONSISTENCY',
        'STATUS', 'VISIBILITY', 'RECOGNITION'
      ];
      const validLevels = ['LOW', 'MEDIUM', 'HIGH'];

      if (!Array.isArray(ratings) || ratings.length !== 20) {
        return res.status(400).json({
          error: 'Validation error',
          message: 'Ratings must be an array with exactly 20 items'
        });
      }

      for (const rating of ratings) {
        if (!validPrinciples.includes(rating.principle) ||
            !validSubCategories.includes(rating.subCategory) ||
            !validLevels.includes(rating.currentRating) ||
            !validLevels.includes(rating.importance)) {
          return res.status(400).json({
            error: 'Validation error',
            message: 'Invalid rating data'
          });
        }
      }

      // Update ratings
      await prisma.bicepsRating.deleteMany({
        where: { assessmentId: id }
      });

      await prisma.bicepsRating.createMany({
        data: ratings.map((rating: any) => ({
          assessmentId: id,
          principle: rating.principle,
          subCategory: rating.subCategory,
          currentRating: rating.currentRating,
          importance: rating.importance,
          alignment: calculateAlignment(rating.currentRating, rating.importance),
          improvementIdeas: rating.improvementIdeas || null
        }))
      });
    }

    // Fetch updated assessment
    const updatedAssessment = await prisma.assessment.findUnique({
      where: { id },
      include: {
        ratings: {
          orderBy: { principle: 'asc' }
        }
      }
    });

    res.json({
      message: 'Assessment updated successfully',
      assessment: updatedAssessment
    });
  } catch (error) {
    console.error('Error updating assessment:', error);
    res.status(500).json({
      error: 'Failed to update assessment',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete an assessment
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Check if assessment exists and user has permission
    const assessment = await prisma.assessment.findFirst({
      where: {
        id,
        userId
      }
    });

    if (!assessment) {
      return res.status(404).json({
        error: 'Assessment not found',
        message: 'Assessment not found or you do not have permission to delete it'
      });
    }

    // Delete assessment (ratings will be deleted automatically due to cascade)
    await prisma.assessment.delete({
      where: { id }
    });

    res.json({
      message: 'Assessment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting assessment:', error);
    res.status(500).json({
      error: 'Failed to delete assessment',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get assessment statistics for the user
router.get('/stats/summary', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;

    const stats = await prisma.assessment.aggregate({
      where: { userId },
      _count: {
        id: true
      }
    });

    const latestAssessment = await prisma.assessment.findFirst({
      where: { userId },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' }
      ],
      include: {
        ratings: {
          orderBy: { principle: 'asc' }
        }
      }
    });

    const monthlyStats = await prisma.assessment.groupBy({
      by: ['year', 'month'],
      where: { userId },
      _count: {
        id: true
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' }
      ],
      take: 12
    });

    res.json({
      totalAssessments: stats._count.id,
      latestAssessment,
      monthlyStats
    });
  } catch (error) {
    console.error('Error fetching assessment stats:', error);
    res.status(500).json({
      error: 'Failed to fetch assessment statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
