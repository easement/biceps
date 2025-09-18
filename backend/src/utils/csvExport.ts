import { Parser } from 'json2csv';
import { Assessment, User, BicepsRating, Team } from '@prisma/client';

export interface ExportAssessment extends Assessment {
  user: Pick<User, 'id' | 'email' | 'firstName' | 'lastName'>;
  ratings: BicepsRating[];
  team?: Pick<Team, 'id' | 'name'> | null;
}

export interface ExportOptions {
  format: 'csv' | 'json';
  includeUserInfo: boolean;
  includeTeamInfo: boolean;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  principles?: string[];
  subCategories?: string[];
}

export function generateCSV(assessments: ExportAssessment[], options: ExportOptions = { format: 'csv', includeUserInfo: true, includeTeamInfo: true }): string {
  // Flatten the data for CSV export
  const flatData: any[] = [];

  assessments.forEach(assessment => {
    assessment.ratings.forEach(rating => {
      const row: any = {
        // Assessment info
        assessmentId: assessment.id,
        month: assessment.month,
        year: assessment.year,
        assessmentCreatedAt: assessment.createdAt.toISOString(),
        
        // Rating info
        principle: rating.principle,
        subCategory: rating.subCategory,
        currentRating: rating.currentRating,
        importance: rating.importance,
        alignment: rating.alignment,
        improvementIdeas: rating.improvementIdeas || '',
        ratingCreatedAt: rating.createdAt.toISOString(),
      };

      // Add user info if requested
      if (options.includeUserInfo) {
        row.userId = assessment.user.id;
        row.userEmail = assessment.user.email;
        row.firstName = assessment.user.firstName;
        row.lastName = assessment.user.lastName;
      }

      // Add team info if requested
      if (options.includeTeamInfo && assessment.team) {
        row.teamId = assessment.team.id;
        row.teamName = assessment.team.name;
      }

      // Filter by principles if specified
      if (options.principles && options.principles.length > 0) {
        if (!options.principles.includes(rating.principle)) {
          return;
        }
      }

      // Filter by sub-categories if specified
      if (options.subCategories && options.subCategories.length > 0) {
        if (!options.subCategories.includes(rating.subCategory)) {
          return;
        }
      }

      flatData.push(row);
    });
  });

  // Define CSV fields
  const csvFields = [
    'assessmentId',
    'month',
    'year',
    'assessmentCreatedAt',
    ...(options.includeUserInfo ? ['userId', 'userEmail', 'firstName', 'lastName'] : []),
    ...(options.includeTeamInfo ? ['teamId', 'teamName'] : []),
    'principle',
    'subCategory',
    'currentRating',
    'importance',
    'alignment',
    'improvementIdeas',
    'ratingCreatedAt'
  ];

  const parser = new Parser({ fields: csvFields });
  return parser.parse(flatData);
}

export function generateJSON(assessments: ExportAssessment[], options: ExportOptions): string {
  // Create a clean JSON structure
  const exportData = {
    exportedAt: new Date().toISOString(),
    totalAssessments: assessments.length,
    totalRatings: assessments.reduce((sum, a) => sum + a.ratings.length, 0),
    options: {
      includeUserInfo: options.includeUserInfo,
      includeTeamInfo: options.includeTeamInfo,
      dateRange: options.dateRange,
      principles: options.principles,
      subCategories: options.subCategories
    },
    assessments: assessments.map(assessment => ({
      id: assessment.id,
      month: assessment.month,
      year: assessment.year,
      createdAt: assessment.createdAt,
      updatedAt: assessment.updatedAt,
      ...(options.includeUserInfo ? {
        user: {
          id: assessment.user.id,
          email: assessment.user.email,
          firstName: assessment.user.firstName,
          lastName: assessment.user.lastName
        }
      } : {}),
      ...(options.includeTeamInfo && assessment.team ? {
        team: {
          id: assessment.team.id,
          name: assessment.team.name
        }
      } : {}),
      ratings: assessment.ratings
        .filter(rating => {
          // Filter by principles if specified
          if (options.principles && options.principles.length > 0) {
            if (!options.principles.includes(rating.principle)) {
              return false;
            }
          }
          
          // Filter by sub-categories if specified
          if (options.subCategories && options.subCategories.length > 0) {
            if (!options.subCategories.includes(rating.subCategory)) {
              return false;
            }
          }
          
          return true;
        })
        .map(rating => ({
          id: rating.id,
          principle: rating.principle,
          subCategory: rating.subCategory,
          currentRating: rating.currentRating,
          importance: rating.importance,
          alignment: rating.alignment,
          improvementIdeas: rating.improvementIdeas,
          createdAt: rating.createdAt,
          updatedAt: rating.updatedAt
        }))
    }))
  };

  return JSON.stringify(exportData, null, 2);
}

export function generateSummaryCSV(assessments: ExportAssessment[]): string {
  // Generate a summary view with one row per assessment
  const summaryData = assessments.map(assessment => {
    // Calculate summary statistics
    const ratings = assessment.ratings;
    const principleAverages = new Map<string, { current: number[], importance: number[], alignment: number[] }>();
    
    ratings.forEach(rating => {
      if (!principleAverages.has(rating.principle)) {
        principleAverages.set(rating.principle, { current: [], importance: [], alignment: [] });
      }
      
      const group = principleAverages.get(rating.principle)!;
      group.current.push(getRatingValue(rating.currentRating));
      group.importance.push(getRatingValue(rating.importance));
      group.alignment.push(getRatingValue(rating.alignment));
    });

    const summary: any = {
      assessmentId: assessment.id,
      userId: assessment.user.id,
      userEmail: assessment.user.email,
      firstName: assessment.user.firstName,
      lastName: assessment.user.lastName,
      month: assessment.month,
      year: assessment.year,
      totalRatings: ratings.length,
      assessmentCreatedAt: assessment.createdAt.toISOString()
    };

    // Add team info if available
    if (assessment.team) {
      summary.teamId = assessment.team.id;
      summary.teamName = assessment.team.name;
    }

    // Add principle averages
    principleAverages.forEach((values, principle) => {
      const avgCurrent = values.current.reduce((sum, val) => sum + val, 0) / values.current.length;
      const avgImportance = values.importance.reduce((sum, val) => sum + val, 0) / values.importance.length;
      const avgAlignment = values.alignment.reduce((sum, val) => sum + val, 0) / values.alignment.length;
      
      summary[`${principle}_current_avg`] = Math.round(avgCurrent * 10) / 10;
      summary[`${principle}_importance_avg`] = Math.round(avgImportance * 10) / 10;
      summary[`${principle}_alignment_avg`] = Math.round(avgAlignment * 10) / 10;
    });

    return summary;
  });

  const parser = new Parser();
  return parser.parse(summaryData);
}

function getRatingValue(rating: string): number {
  switch (rating) {
    case 'LOW': return 1;
    case 'MEDIUM': return 2;
    case 'HIGH': return 3;
    default: return 0;
  }
}

export function getExportFilename(format: 'csv' | 'json' | 'pdf', type: 'detailed' | 'summary' = 'detailed', prefix: string = 'biceps_export'): string {
  const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const typeStr = type === 'summary' ? '_summary' : '';
  return `${prefix}${typeStr}_${timestamp}.${format}`;
}
