import express from 'express';
import prisma from '../utils/database';
import { authenticateToken, requireManager } from '../middleware/auth';
import { RatingLevel } from '@prisma/client';

const router = express.Router();

// Helper function to convert rating to numeric value
const getRatingValue = (rating: RatingLevel): number => {
  switch (rating) {
    case 'LOW': return 1;
    case 'MEDIUM': return 2;
    case 'HIGH': return 3;
    default: return 0;
  }
};

// Get all teams (managers and admins only)
router.get('/', authenticateToken, requireManager, async (req, res) => {
  try {
    const userRole = req.user!.role;
    const userId = req.user!.id;

    let whereClause: any = {};

    // If user is MANAGER (not ADMIN), only show teams they manage
    if (userRole === 'MANAGER') {
      whereClause.managerId = userId;
    }

    const teams = await prisma.team.findMany({
      where: whereClause,
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true
              }
            }
          }
        },
        _count: {
          select: {
            members: true,
            assessments: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      teams,
      count: teams.length
    });
  } catch (error) {
    console.error('Error fetching teams:', error);
    res.status(500).json({
      error: 'Failed to fetch teams',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get teams that the user is a member of
router.get('/my-teams', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;

    const teamMemberships = await prisma.teamMembership.findMany({
      where: { userId },
      include: {
        team: {
          include: {
            manager: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            _count: {
              select: {
                members: true
              }
            }
          }
        }
      }
    });

    const teams = teamMemberships.map(membership => membership.team);

    res.json({
      teams,
      count: teams.length
    });
  } catch (error) {
    console.error('Error fetching user teams:', error);
    res.status(500).json({
      error: 'Failed to fetch teams',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a specific team by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    // Check if user has access to this team
    const teamMembership = await prisma.teamMembership.findFirst({
      where: {
        teamId: id,
        userId
      }
    });

    const team = await prisma.team.findFirst({
      where: {
        id,
        OR: [
          { managerId: userId }, // User is manager
          { members: { some: { userId } } } // User is member
        ]
      }
    });

    if (!team && userRole !== 'ADMIN') {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found or you do not have permission to view it'
      });
    }

    const teamWithDetails = await prisma.team.findUnique({
      where: { id },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true
              }
            }
          }
        },
        assessments: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            },
            ratings: {
              orderBy: { principle: 'asc' }
            }
          },
          orderBy: [
            { year: 'desc' },
            { month: 'desc' }
          ]
        },
        _count: {
          select: {
            members: true,
            assessments: true
          }
        }
      }
    });

    if (!teamWithDetails) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found'
      });
    }

    res.json({ team: teamWithDetails });
  } catch (error) {
    console.error('Error fetching team:', error);
    res.status(500).json({
      error: 'Failed to fetch team',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create a new team (managers and admins only)
router.post('/', authenticateToken, requireManager, async (req, res) => {
  try {
    const managerId = req.user!.id;
    const { name, description, memberEmails } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Team name is required'
      });
    }

    // Create team
    const team = await prisma.team.create({
      data: {
        name,
        description: description || null,
        managerId
      },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Add members if provided
    if (memberEmails && Array.isArray(memberEmails) && memberEmails.length > 0) {
      const users = await prisma.user.findMany({
        where: {
          email: { in: memberEmails }
        }
      });

      if (users.length > 0) {
        await prisma.teamMembership.createMany({
          data: users.map(user => ({
            userId: user.id,
            teamId: team.id
          })),
          skipDuplicates: true
        });
      }
    }

    // Fetch team with members
    const teamWithMembers = await prisma.team.findUnique({
      where: { id: team.id },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true
              }
            }
          }
        }
      }
    });

    res.status(201).json({
      message: 'Team created successfully',
      team: teamWithMembers
    });
  } catch (error) {
    console.error('Error creating team:', error);
    res.status(500).json({
      error: 'Failed to create team',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update a team (managers and admins only)
router.put('/:id', authenticateToken, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;
    const { name, description } = req.body;

    // Check if user has permission to update this team
    const team = await prisma.team.findFirst({
      where: {
        id,
        OR: [
          { managerId: userId },
          ...(userRole === 'ADMIN' ? [{}] : [])
        ]
      }
    });

    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found or you do not have permission to update it'
      });
    }

    // Update team
    const updatedTeam = await prisma.team.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description })
      },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true
              }
            }
          }
        }
      }
    });

    res.json({
      message: 'Team updated successfully',
      team: updatedTeam
    });
  } catch (error) {
    console.error('Error updating team:', error);
    res.status(500).json({
      error: 'Failed to update team',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Add members to a team
router.post('/:id/members', authenticateToken, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;
    const { memberEmails } = req.body;

    // Check if user has permission to manage this team
    const team = await prisma.team.findFirst({
      where: {
        id,
        OR: [
          { managerId: userId },
          ...(userRole === 'ADMIN' ? [{}] : [])
        ]
      }
    });

    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found or you do not have permission to manage it'
      });
    }

    if (!memberEmails || !Array.isArray(memberEmails)) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'memberEmails must be an array of email addresses'
      });
    }

    // Find users by email
    const users = await prisma.user.findMany({
      where: {
        email: { in: memberEmails }
      }
    });

    if (users.length === 0) {
      return res.status(400).json({
        error: 'No users found',
        message: 'No users found with the provided email addresses'
      });
    }

    // Add members to team
    const memberships = await prisma.teamMembership.createMany({
      data: users.map(user => ({
        userId: user.id,
        teamId: id
      })),
      skipDuplicates: true
    });

    res.json({
      message: `${memberships.count} members added to team successfully`,
      addedCount: memberships.count
    });
  } catch (error) {
    console.error('Error adding team members:', error);
    res.status(500).json({
      error: 'Failed to add team members',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Remove a member from a team
router.delete('/:id/members/:userId', authenticateToken, requireManager, async (req, res) => {
  try {
    const { id, userId: memberId } = req.params;
    const currentUserId = req.user!.id;
    const userRole = req.user!.role;

    // Check if user has permission to manage this team
    const team = await prisma.team.findFirst({
      where: {
        id,
        OR: [
          { managerId: currentUserId },
          ...(userRole === 'ADMIN' ? [{}] : [])
        ]
      }
    });

    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found or you do not have permission to manage it'
      });
    }

    // Remove member from team
    const deletedMembership = await prisma.teamMembership.deleteMany({
      where: {
        teamId: id,
        userId: memberId
      }
    });

    if (deletedMembership.count === 0) {
      return res.status(404).json({
        error: 'Member not found',
        message: 'Member not found in this team'
      });
    }

    res.json({
      message: 'Member removed from team successfully'
    });
  } catch (error) {
    console.error('Error removing team member:', error);
    res.status(500).json({
      error: 'Failed to remove team member',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete a team (managers and admins only)
router.delete('/:id', authenticateToken, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    // Check if user has permission to delete this team
    const team = await prisma.team.findFirst({
      where: {
        id,
        OR: [
          { managerId: userId },
          ...(userRole === 'ADMIN' ? [{}] : [])
        ]
      }
    });

    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found or you do not have permission to delete it'
      });
    }

    // Delete team (memberships and assessments will be handled by cascade)
    await prisma.team.delete({
      where: { id }
    });

    res.json({
      message: 'Team deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting team:', error);
    res.status(500).json({
      error: 'Failed to delete team',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get team analytics - aggregated BICEPS data for a team
router.get('/:id/analytics', authenticateToken, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    // Check if user has permission to view this team's analytics
    const team = await prisma.team.findFirst({
      where: {
        id,
        OR: [
          { managerId: userId },
          ...(userRole === 'ADMIN' ? [{}] : [])
        ]
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({
        error: 'Team not found',
        message: 'Team not found or you do not have permission to view its analytics'
      });
    }

    // Get all team member user IDs
    const memberIds = team.members.map(member => member.userId);

    if (memberIds.length === 0) {
      return res.json({
        team: {
          id: team.id,
          name: team.name,
          description: team.description,
          memberCount: 0
        },
        analytics: {
          aggregatedRatings: [],
          memberComparisons: [],
          teamAverages: {},
          recentActivity: []
        }
      });
    }

    // Get the most recent assessment for each team member
    const recentAssessments = await prisma.assessment.findMany({
      where: {
        userId: { in: memberIds }
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        ratings: {
          orderBy: { principle: 'asc' }
        }
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' }
      ]
    });

    // Group assessments by user and get the most recent one for each
    const latestAssessmentsByUser = new Map();
    recentAssessments.forEach(assessment => {
      if (!latestAssessmentsByUser.has(assessment.userId)) {
        latestAssessmentsByUser.set(assessment.userId, assessment);
      }
    });

    const latestAssessments = Array.from(latestAssessmentsByUser.values());

    // Calculate aggregated ratings by principle
    const principleAggregates = new Map();
    
    latestAssessments.forEach(assessment => {
      assessment.ratings.forEach((rating: any) => {
        const key = `${rating.principle}-${rating.subCategory}`;
        if (!principleAggregates.has(key)) {
          principleAggregates.set(key, {
            principle: rating.principle,
            subCategory: rating.subCategory,
            currentRatings: [],
            importanceRatings: [],
            alignmentRatings: []
          });
        }
        
        const aggregate = principleAggregates.get(key);
        aggregate.currentRatings.push(getRatingValue(rating.currentRating));
        aggregate.importanceRatings.push(getRatingValue(rating.importance));
        aggregate.alignmentRatings.push(getRatingValue(rating.alignment));
      });
    });

    // Calculate averages for each principle/sub-category
    const aggregatedRatings = Array.from(principleAggregates.values()).map(aggregate => {
      const avgCurrent = aggregate.currentRatings.reduce((sum: number, val: number) => sum + val, 0) / aggregate.currentRatings.length;
      const avgImportance = aggregate.importanceRatings.reduce((sum: number, val: number) => sum + val, 0) / aggregate.importanceRatings.length;
      const avgAlignment = aggregate.alignmentRatings.reduce((sum: number, val: number) => sum + val, 0) / aggregate.alignmentRatings.length;

      return {
        principle: aggregate.principle,
        subCategory: aggregate.subCategory,
        averageCurrentRating: Math.round(avgCurrent * 10) / 10,
        averageImportance: Math.round(avgImportance * 10) / 10,
        averageAlignment: Math.round(avgAlignment * 10) / 10,
        responseCount: aggregate.currentRatings.length
      };
    });

    // Prepare member comparisons
    const memberComparisons = latestAssessments.map(assessment => ({
      user: assessment.user,
      assessmentDate: assessment.createdAt,
      month: assessment.month,
      year: assessment.year,
      ratings: assessment.ratings.map((rating: any) => ({
        principle: rating.principle,
        subCategory: rating.subCategory,
        currentRating: rating.currentRating,
        importance: rating.importance,
        alignment: rating.alignment
      }))
    }));

    // Calculate overall team averages by principle
    const principleGroups = new Map();
    aggregatedRatings.forEach(rating => {
      if (!principleGroups.has(rating.principle)) {
        principleGroups.set(rating.principle, {
          currentRatings: [],
          importanceRatings: [],
          alignmentRatings: []
        });
      }
      const group = principleGroups.get(rating.principle);
      group.currentRatings.push(rating.averageCurrentRating);
      group.importanceRatings.push(rating.averageImportance);
      group.alignmentRatings.push(rating.averageAlignment);
    });

    const teamAverages = Object.fromEntries(
      Array.from(principleGroups.entries()).map(([principle, group]) => [
        principle,
        {
          averageCurrentRating: Math.round((group.currentRatings.reduce((sum: number, val: number) => sum + val, 0) / group.currentRatings.length) * 10) / 10,
          averageImportance: Math.round((group.importanceRatings.reduce((sum: number, val: number) => sum + val, 0) / group.importanceRatings.length) * 10) / 10,
          averageAlignment: Math.round((group.alignmentRatings.reduce((sum: number, val: number) => sum + val, 0) / group.alignmentRatings.length) * 10) / 10
        }
      ])
    );

    // Get recent activity (assessments from last 3 months)
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const recentActivity = await prisma.assessment.findMany({
      where: {
        userId: { in: memberIds },
        createdAt: { gte: threeMonthsAgo }
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    res.json({
      team: {
        id: team.id,
        name: team.name,
        description: team.description,
        memberCount: team.members.length,
        members: team.members.map(member => member.user)
      },
      analytics: {
        aggregatedRatings,
        memberComparisons,
        teamAverages,
        recentActivity: recentActivity.map(assessment => ({
          id: assessment.id,
          user: assessment.user,
          month: assessment.month,
          year: assessment.year,
          createdAt: assessment.createdAt
        }))
      }
    });

  } catch (error) {
    console.error('Error fetching team analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch team analytics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get team trends - historical data over time
router.get('/:id/trends', authenticateToken, requireManager, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;
    
    // Optional query parameters for date range
    const { months = 12 } = req.query;
    const monthsBack = Math.min(parseInt(months as string) || 12, 24); // Max 24 months

    // Check if user has permission to view this team's trends
    const team = await prisma.team.findFirst({
      where: {
        id,
        OR: [
          { managerId: userId },
          ...(userRole === 'ADMIN' ? [{}] : [])
        ]
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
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
        message: 'Team not found or you do not have permission to view its trends'
      });
    }

    const memberIds = team.members.map(member => member.userId);

    if (memberIds.length === 0) {
      return res.json({
        team: {
          id: team.id,
          name: team.name,
          memberCount: 0
        },
        trends: []
      });
    }

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - monthsBack);

    // Get all assessments within the date range
    const assessments = await prisma.assessment.findMany({
      where: {
        userId: { in: memberIds },
        OR: [
          {
            year: { gte: startDate.getFullYear() },
            month: { gte: startDate.getMonth() + 1 }
          },
          {
            year: { gt: startDate.getFullYear() }
          }
        ],
        AND: [
          {
            OR: [
              {
                year: { lte: endDate.getFullYear() },
                month: { lte: endDate.getMonth() + 1 }
              },
              {
                year: { lt: endDate.getFullYear() }
              }
            ]
          }
        ]
      },
      include: {
        ratings: {
          orderBy: { principle: 'asc' }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: [
        { year: 'asc' },
        { month: 'asc' }
      ]
    });

    // Group assessments by month/year and calculate team averages
    const monthlyData = new Map();

    assessments.forEach(assessment => {
      const key = `${assessment.year}-${assessment.month.toString().padStart(2, '0')}`;
      
      if (!monthlyData.has(key)) {
        monthlyData.set(key, {
          year: assessment.year,
          month: assessment.month,
          assessments: [],
          principleAggregates: new Map()
        });
      }

      const monthData = monthlyData.get(key);
      monthData.assessments.push(assessment);

      // Aggregate ratings by principle for this month
      assessment.ratings.forEach(rating => {
        const principleKey = rating.principle;
        if (!monthData.principleAggregates.has(principleKey)) {
          monthData.principleAggregates.set(principleKey, {
            currentRatings: [],
            importanceRatings: [],
            alignmentRatings: []
          });
        }

        const aggregate = monthData.principleAggregates.get(principleKey);
        aggregate.currentRatings.push(getRatingValue(rating.currentRating));
        aggregate.importanceRatings.push(getRatingValue(rating.importance));
        aggregate.alignmentRatings.push(getRatingValue(rating.alignment));
      });
    });

    // Use the getRatingValue function defined above

    // Calculate monthly team averages
    const trends = Array.from(monthlyData.values()).map(monthData => {
      const principleAverages = Object.fromEntries(
        Array.from(monthData.principleAggregates.entries()).map((entry: any) => {
          const [principle, aggregate] = entry;
          return [
          principle,
          {
            averageCurrentRating: Math.round((aggregate.currentRatings.reduce((sum: number, val: number) => sum + val, 0) / aggregate.currentRatings.length) * 10) / 10,
            averageImportance: Math.round((aggregate.importanceRatings.reduce((sum: number, val: number) => sum + val, 0) / aggregate.importanceRatings.length) * 10) / 10,
            averageAlignment: Math.round((aggregate.alignmentRatings.reduce((sum: number, val: number) => sum + val, 0) / aggregate.alignmentRatings.length) * 10) / 10,
            responseCount: aggregate.currentRatings.length
          }
        ];
        })
      );

      return {
        year: monthData.year,
        month: monthData.month,
        period: `${monthData.year}-${monthData.month.toString().padStart(2, '0')}`,
        assessmentCount: monthData.assessments.length,
        principleAverages
      };
    });

    res.json({
      team: {
        id: team.id,
        name: team.name,
        memberCount: team.members.length
      },
      dateRange: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        monthsBack
      },
      trends: trends.sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return a.month - b.month;
      })
    });

  } catch (error) {
    console.error('Error fetching team trends:', error);
    res.status(500).json({
      error: 'Failed to fetch team trends',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
