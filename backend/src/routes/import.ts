import express from 'express';
import multer from 'multer';
import prisma from '../utils/database';
import { authenticateToken, requireManager } from '../middleware/auth';
import { parseCSV, generateSampleCSV, ImportResult, ParsedAssessment } from '../utils/csvImport';
import { UserRole } from '@prisma/client';

const router = express.Router();

// Configure multer for file uploads (memory storage for CSV processing)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// Generate sample CSV template
router.get('/template', authenticateToken, (req, res) => {
  try {
    const csvContent = generateSampleCSV();
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="biceps_import_template.csv"');
    res.send(csvContent);
  } catch (error) {
    console.error('Error generating CSV template:', error);
    res.status(500).json({
      error: 'Failed to generate CSV template',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Preview CSV import (validate and show preview without saving)
router.post('/preview', authenticateToken, upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please upload a CSV file'
      });
    }

    const result: ImportResult = await parseCSV(req.file.buffer);
    
    // Return preview data (first 10 assessments for preview)
    const previewAssessments = result.assessments.slice(0, 10);
    
    res.json({
      success: result.success,
      preview: previewAssessments,
      totalAssessments: result.assessments.length,
      errors: result.errors,
      warnings: result.warnings,
      stats: {
        totalRows: result.totalRows,
        validRows: result.validRows,
        errorRows: result.errors.length,
        assessmentsToImport: result.assessments.length
      }
    });

  } catch (error) {
    console.error('Error previewing CSV import:', error);
    res.status(500).json({
      error: 'Failed to preview import',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Execute CSV import (save data to database)
router.post('/execute', authenticateToken, requireManager, upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please upload a CSV file'
      });
    }

    const { overwriteExisting = false } = req.body;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const result: ImportResult = await parseCSV(req.file.buffer);
    
    if (!result.success) {
      return res.status(400).json({
        error: 'CSV validation failed',
        message: 'Please fix the errors and try again',
        errors: result.errors,
        warnings: result.warnings
      });
    }

    // Process imports
    const importStats = {
      created: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      usersMissingOrCreated: 0
    };

    const importErrors: string[] = [];

    for (const assessment of result.assessments) {
      try {
        // Find or create user
        let targetUser;
        
        if (assessment.userId) {
          // Try to find by user ID first
          targetUser = await prisma.user.findUnique({
            where: { id: assessment.userId }
          });
        }
        
        if (!targetUser && assessment.email) {
          // Try to find by email
          targetUser = await prisma.user.findUnique({
            where: { email: assessment.email }
          });
        }

        if (!targetUser) {
          // Create new user if we have enough information
          if (assessment.email && assessment.firstName && assessment.lastName) {
            try {
              targetUser = await prisma.user.create({
                data: {
                  email: assessment.email,
                  firstName: assessment.firstName,
                  lastName: assessment.lastName,
                  password: 'temp_password_needs_reset', // User will need to reset
                  role: UserRole.INDIVIDUAL
                }
              });
              importStats.usersMissingOrCreated++;
            } catch (createError) {
              importErrors.push(`Failed to create user ${assessment.email}: ${createError}`);
              importStats.errors++;
              continue;
            }
          } else {
            importErrors.push(`Cannot find or create user for assessment ${assessment.month}/${assessment.year}`);
            importStats.errors++;
            continue;
          }
        }

        // Check if user has permission to import for this user
        if (userRole !== UserRole.ADMIN && targetUser.id !== userId) {
          // Managers can only import for their team members
          if (userRole === UserRole.MANAGER) {
            const isTeamMember = await prisma.teamMembership.findFirst({
              where: {
                userId: targetUser.id,
                team: { managerId: userId }
              }
            });
            
            if (!isTeamMember) {
              importErrors.push(`No permission to import data for user ${targetUser.email}`);
              importStats.errors++;
              continue;
            }
          } else {
            importErrors.push(`No permission to import data for user ${targetUser.email}`);
            importStats.errors++;
            continue;
          }
        }

        // Check if assessment already exists
        const existingAssessment = await prisma.assessment.findUnique({
          where: {
            userId_month_year: {
              userId: targetUser.id,
              month: assessment.month,
              year: assessment.year
            }
          },
          include: {
            ratings: true
          }
        });

        if (existingAssessment && !overwriteExisting) {
          importStats.skipped++;
          continue;
        }

        if (existingAssessment && overwriteExisting) {
          // Delete existing ratings and update assessment
          await prisma.bicepsRating.deleteMany({
            where: { assessmentId: existingAssessment.id }
          });

          await prisma.assessment.update({
            where: { id: existingAssessment.id },
            data: {
              teamId: assessment.teamId || existingAssessment.teamId,
              ratings: {
                create: assessment.ratings.map(rating => ({
                  principle: rating.principle,
                  subCategory: rating.subCategory,
                  currentRating: rating.currentRating,
                  importance: rating.importance,
                  alignment: rating.alignment,
                  improvementIdeas: rating.improvementIdeas
                }))
              }
            }
          });

          importStats.updated++;
        } else {
          // Create new assessment
          await prisma.assessment.create({
            data: {
              userId: targetUser.id,
              month: assessment.month,
              year: assessment.year,
              teamId: assessment.teamId,
              ratings: {
                create: assessment.ratings.map(rating => ({
                  principle: rating.principle,
                  subCategory: rating.subCategory,
                  currentRating: rating.currentRating,
                  importance: rating.importance,
                  alignment: rating.alignment,
                  improvementIdeas: rating.improvementIdeas
                }))
              }
            }
          });

          importStats.created++;
        }

      } catch (assessmentError) {
        console.error('Error importing assessment:', assessmentError);
        importErrors.push(`Failed to import assessment: ${assessmentError}`);
        importStats.errors++;
      }
    }

    res.json({
      success: true,
      message: 'Import completed',
      stats: importStats,
      errors: importErrors,
      warnings: result.warnings
    });

  } catch (error) {
    console.error('Error executing CSV import:', error);
    res.status(500).json({
      error: 'Failed to execute import',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get import history (for managers/admins)
router.get('/history', authenticateToken, requireManager, async (req, res) => {
  try {
    // For now, we'll return recent assessments as a proxy for import history
    // In a production system, you'd want to track actual import operations
    
    const recentAssessments = await prisma.assessment.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
        }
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
          select: {
            id: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 50
    });

    const history = recentAssessments.map(assessment => ({
      id: assessment.id,
      user: assessment.user,
      month: assessment.month,
      year: assessment.year,
      ratingsCount: assessment.ratings.length,
      createdAt: assessment.createdAt,
      updatedAt: assessment.updatedAt
    }));

    res.json({
      history,
      totalRecent: history.length
    });

  } catch (error) {
    console.error('Error fetching import history:', error);
    res.status(500).json({
      error: 'Failed to fetch import history',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
