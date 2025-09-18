import prisma from './database';
import { generateCSV, generateJSON } from './csvExport';

export interface DataDeletionRequest {
  userId: string;
  requestedAt: Date;
  reason?: string;
  includeAssessments: boolean;
  includeTeamMemberships: boolean;
  includeAllData: boolean;
}

export interface DataExportRequest {
  userId: string;
  requestedAt: Date;
  format: 'csv' | 'json';
  includeAssessments: boolean;
  includeTeamMemberships: boolean;
  includePersonalInfo: boolean;
}

export interface GDPRDataExport {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  };
  assessments?: Array<{
    id: string;
    month: number;
    year: number;
    teamId: string | null;
    createdAt: Date;
    updatedAt: Date;
    ratings: Array<{
      id: string;
      principle: string;
      subCategory: string;
      currentRating: string;
      importance: string;
      alignment: string;
      improvementIdeas: string | null;
      createdAt: Date;
      updatedAt: Date;
    }>;
  }>;
  teamMemberships?: Array<{
    id: string;
    teamId: string;
    teamName: string;
    joinedAt: Date;
  }>;
  auditLog?: Array<{
    action: string;
    timestamp: Date;
    details: string;
  }>;
}

// Export all user data for GDPR compliance
export async function exportUserData(userId: string, options: DataExportRequest): Promise<GDPRDataExport> {
  // Get user data
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      createdAt: true,
      updatedAt: true
    }
  });

  if (!user) {
    throw new Error('User not found');
  }

  const exportData: GDPRDataExport = {
    user
  };

  // Include assessments if requested
  if (options.includeAssessments) {
    const assessments = await prisma.assessment.findMany({
      where: { userId },
      include: {
        ratings: {
          orderBy: [
            { principle: 'asc' },
            { subCategory: 'asc' }
          ]
        }
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' }
      ]
    });

    exportData.assessments = assessments;
  }

  // Include team memberships if requested
  if (options.includeTeamMemberships) {
    const memberships = await prisma.teamMembership.findMany({
      where: { userId },
      include: {
        team: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    exportData.teamMemberships = memberships.map(membership => ({
      id: membership.id,
      teamId: membership.teamId,
      teamName: membership.team.name,
      joinedAt: new Date() // TeamMembership model doesn't have createdAt field
    }));
  }

  // Note: In a production system, you would also include audit logs
  // For now, we'll add a placeholder
  exportData.auditLog = [
    {
      action: 'DATA_EXPORT_REQUESTED',
      timestamp: new Date(),
      details: `User ${userId} requested data export`
    }
  ];

  return exportData;
}

// Delete user data (GDPR Right to be Forgotten)
export async function deleteUserData(userId: string, options: DataDeletionRequest): Promise<{
  success: boolean;
  deletedItems: {
    user: boolean;
    assessments: number;
    teamMemberships: number;
    ratings: number;
  };
  errors: string[];
}> {
  const deletedItems = {
    user: false,
    assessments: 0,
    teamMemberships: 0,
    ratings: 0
  };
  const errors: string[] = [];

  try {
    // Start transaction
    await prisma.$transaction(async (tx) => {
      // Delete assessments and ratings if requested
      if (options.includeAssessments) {
        // Get assessment IDs first
        const assessments = await tx.assessment.findMany({
          where: { userId },
          select: { id: true }
        });

        if (assessments.length > 0) {
          const assessmentIds = assessments.map(a => a.id);
          
          // Delete ratings first (foreign key constraint)
          const deletedRatings = await tx.bicepsRating.deleteMany({
            where: { assessmentId: { in: assessmentIds } }
          });
          deletedItems.ratings = deletedRatings.count;

          // Delete assessments
          const deletedAssessments = await tx.assessment.deleteMany({
            where: { userId }
          });
          deletedItems.assessments = deletedAssessments.count;
        }
      }

      // Delete team memberships if requested
      if (options.includeTeamMemberships) {
        const deletedMemberships = await tx.teamMembership.deleteMany({
          where: { userId }
        });
        deletedItems.teamMemberships = deletedMemberships.count;
      }

      // Delete user account if requested (complete deletion)
      if (options.includeAllData) {
        // Check if user is a team manager
        const managedTeams = await tx.team.findMany({
          where: { managerId: userId },
          select: { id: true, name: true }
        });

        if (managedTeams.length > 0) {
          errors.push(`Cannot delete user: manages ${managedTeams.length} team(s). Please transfer team management first.`);
          return;
        }

        // Delete the user account
        await tx.user.delete({
          where: { id: userId }
        });
        deletedItems.user = true;
      } else {
        // Anonymize user data instead of deleting
        await tx.user.update({
          where: { id: userId },
          data: {
            email: `deleted_user_${userId}@anonymized.local`,
            firstName: 'Deleted',
            lastName: 'User',
            password: 'ACCOUNT_DELETED'
          }
        });
        deletedItems.user = true;
      }
    });

    return {
      success: true,
      deletedItems,
      errors
    };

  } catch (error) {
    console.error('Error deleting user data:', error);
    errors.push(error instanceof Error ? error.message : 'Unknown error during deletion');
    
    return {
      success: false,
      deletedItems,
      errors
    };
  }
}

// Audit logging function
export function logGDPRAction(userId: string, action: string, details: any = {}) {
  console.log(`[GDPR] ${new Date().toISOString()} - User: ${userId} - Action: ${action} - Details: ${JSON.stringify(details)}`);
  
  // In a production system, you would store this in a dedicated audit table
  // For now, we're just logging to console
}

// Check user consent status
export async function getUserConsent(userId: string): Promise<{
  hasConsent: boolean;
  consentDate?: Date;
  consentVersion?: string;
}> {
  // In a production system, you would have a consent table
  // For now, we'll return a default consent status
  return {
    hasConsent: true,
    consentDate: new Date(),
    consentVersion: '1.0'
  };
}

// Data retention policy checker
export async function checkDataRetention(): Promise<{
  usersToArchive: string[];
  assessmentsToDelete: string[];
  recommendations: string[];
}> {
  const recommendations: string[] = [];
  const usersToArchive: string[] = [];
  const assessmentsToDelete: string[] = [];

  try {
    // Find inactive users (no assessments in last 2 years)
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

    const inactiveUsers = await prisma.user.findMany({
      where: {
        AND: [
          {
            assessments: {
              none: {
                createdAt: { gte: twoYearsAgo }
              }
            }
          },
          {
            createdAt: { lt: twoYearsAgo }
          }
        ]
      },
      select: { id: true, email: true, createdAt: true }
    });

    if (inactiveUsers.length > 0) {
      usersToArchive.push(...inactiveUsers.map(user => user.id));
      recommendations.push(`${inactiveUsers.length} inactive users found (no activity in 2+ years)`);
    }

    // Find old assessments (older than 7 years)
    const sevenYearsAgo = new Date();
    sevenYearsAgo.setFullYear(sevenYearsAgo.getFullYear() - 7);

    const oldAssessments = await prisma.assessment.findMany({
      where: {
        createdAt: { lt: sevenYearsAgo }
      },
      select: { id: true }
    });

    if (oldAssessments.length > 0) {
      assessmentsToDelete.push(...oldAssessments.map(assessment => assessment.id));
      recommendations.push(`${oldAssessments.length} assessments older than 7 years found`);
    }

    return {
      usersToArchive,
      assessmentsToDelete,
      recommendations
    };

  } catch (error) {
    console.error('Error checking data retention:', error);
    return {
      usersToArchive: [],
      assessmentsToDelete: [],
      recommendations: ['Error checking data retention policies']
    };
  }
}
