import csv from 'csv-parser';
import { Readable } from 'stream';
import { BicepsPrinciple, BicepsSubCategory, RatingLevel } from '@prisma/client';
import { calculateAlignment } from './alignment';

export interface ImportRow {
  userId?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  month?: string;
  year?: string;
  teamId?: string;
  principle?: string;
  subCategory?: string;
  currentRating?: string;
  importance?: string;
  improvementIdeas?: string;
  [key: string]: string | undefined;
}

export interface ParsedAssessment {
  userId?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  month: number;
  year: number;
  teamId?: string;
  ratings: Array<{
    principle: BicepsPrinciple;
    subCategory: BicepsSubCategory;
    currentRating: RatingLevel;
    importance: RatingLevel;
    alignment: RatingLevel;
    improvementIdeas?: string;
  }>;
}

export interface ImportValidationError {
  row: number;
  field: string;
  value: string;
  message: string;
}

export interface ImportResult {
  success: boolean;
  assessments: ParsedAssessment[];
  errors: ImportValidationError[];
  warnings: string[];
  totalRows: number;
  validRows: number;
}

// Mapping helpers for different CSV formats
const FIELD_MAPPINGS: Record<string, string[]> = {
  userId: ['userId', 'user_id', 'id'],
  email: ['email', 'userEmail', 'user_email'],
  firstName: ['firstName', 'first_name', 'fname', 'givenName'],
  lastName: ['lastName', 'last_name', 'lname', 'surname'],
  month: ['month', 'assessmentMonth', 'assessment_month'],
  year: ['year', 'assessmentYear', 'assessment_year'],
  teamId: ['teamId', 'team_id', 'team'],
  principle: ['principle', 'bicepsPrinciple', 'biceps_principle'],
  subCategory: ['subCategory', 'sub_category', 'subcategory', 'category'],
  currentRating: ['currentRating', 'current_rating', 'rating', 'current'],
  importance: ['importance', 'importanceRating', 'importance_rating'],
  improvementIdeas: ['improvementIdeas', 'improvement_ideas', 'ideas', 'suggestions']
};

const VALID_PRINCIPLES = Object.values(BicepsPrinciple);
const VALID_SUB_CATEGORIES = Object.values(BicepsSubCategory);
const VALID_RATINGS = Object.values(RatingLevel);

function normalizeFieldName(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  
  for (const [standardField, alternatives] of Object.entries(FIELD_MAPPINGS)) {
    for (const header of headers) {
      const normalizedHeader = header.toLowerCase().trim();
      if (alternatives.some(alt => alt.toLowerCase() === normalizedHeader)) {
        mapping[standardField] = header;
        break;
      }
    }
  }
  
  return mapping;
}

function validateRating(value: string): RatingLevel | null {
  const normalized = value.toUpperCase().trim();
  
  // Handle different rating formats
  if (normalized === 'HIGH' || normalized === '3' || normalized === 'H') {
    return RatingLevel.HIGH;
  }
  if (normalized === 'MEDIUM' || normalized === '2' || normalized === 'M') {
    return RatingLevel.MEDIUM;
  }
  if (normalized === 'LOW' || normalized === '1' || normalized === 'L') {
    return RatingLevel.LOW;
  }
  
  return null;
}

function validatePrinciple(value: string): BicepsPrinciple | null {
  const normalized = value.toUpperCase().trim();
  
  // Handle different principle formats
  const principleMap: Record<string, BicepsPrinciple> = {
    'BELONGING': BicepsPrinciple.BELONGING,
    'IMPROVEMENT': BicepsPrinciple.IMPROVEMENT,
    'PROGRESS': BicepsPrinciple.IMPROVEMENT, // Alternative name
    'CHOICE': BicepsPrinciple.CHOICE,
    'EQUALITY': BicepsPrinciple.EQUALITY,
    'FAIRNESS': BicepsPrinciple.EQUALITY, // Alternative name
    'PREDICTABILITY': BicepsPrinciple.PREDICTABILITY,
    'SIGNIFICANCE': BicepsPrinciple.SIGNIFICANCE
  };
  
  return principleMap[normalized] || null;
}

function validateSubCategory(value: string): BicepsSubCategory | null {
  const normalized = value.toUpperCase().trim().replace(/\s+/g, '_');
  
  // Try direct match first
  if (VALID_SUB_CATEGORIES.includes(normalized as BicepsSubCategory)) {
    return normalized as BicepsSubCategory;
  }
  
  // Handle alternative names
  const subCategoryMap: Record<string, BicepsSubCategory> = {
    'COMMUNITY_WELLBEING': BicepsSubCategory.COMMUNITY_WELLBEING,
    'COMMUNITY_WELL_BEING': BicepsSubCategory.COMMUNITY_WELLBEING,
    'WELLBEING': BicepsSubCategory.COMMUNITY_WELLBEING,
    'PROGRESS_TOWARDS_PURPOSE': BicepsSubCategory.PROGRESS_TOWARDS_PURPOSE,
    'PURPOSE': BicepsSubCategory.PROGRESS_TOWARDS_PURPOSE,
    'IMPROVING_LIVES_OF_OTHERS': BicepsSubCategory.IMPROVING_LIVES_OF_OTHERS,
    'HELPING_OTHERS': BicepsSubCategory.IMPROVING_LIVES_OF_OTHERS,
    'PERSONAL_GROWTH': BicepsSubCategory.PERSONAL_GROWTH,
    'GROWTH': BicepsSubCategory.PERSONAL_GROWTH,
    'CHOICE_FLEXIBILITY': BicepsSubCategory.CHOICE_FLEXIBILITY,
    'FLEXIBILITY': BicepsSubCategory.CHOICE_FLEXIBILITY,
    'DECISION_MAKING': BicepsSubCategory.DECISION_MAKING,
    'DECISIONS': BicepsSubCategory.DECISION_MAKING,
    'ACCESS_TO_RESOURCES': BicepsSubCategory.ACCESS_TO_RESOURCES,
    'RESOURCES': BicepsSubCategory.ACCESS_TO_RESOURCES,
    'ACCESS_TO_INFORMATION': BicepsSubCategory.ACCESS_TO_INFORMATION,
    'INFORMATION': BicepsSubCategory.ACCESS_TO_INFORMATION,
    'EQUAL_RECIPROCITY': BicepsSubCategory.EQUAL_RECIPROCITY,
    'RECIPROCITY': BicepsSubCategory.EQUAL_RECIPROCITY,
    'FAIR_DECISIONS': BicepsSubCategory.FAIR_DECISIONS,
    'RESOURCES_CERTAINTY': BicepsSubCategory.RESOURCES_CERTAINTY,
    'TIME_CERTAINTY': BicepsSubCategory.TIME_CERTAINTY,
    'FUTURE_CHALLENGES': BicepsSubCategory.FUTURE_CHALLENGES,
    'CHALLENGES': BicepsSubCategory.FUTURE_CHALLENGES,
    'DIRECTION_CONSISTENCY': BicepsSubCategory.DIRECTION_CONSISTENCY,
    'CONSISTENCY': BicepsSubCategory.DIRECTION_CONSISTENCY,
    'VISIBILITY': BicepsSubCategory.VISIBILITY,
    'RECOGNITION': BicepsSubCategory.RECOGNITION
  };
  
  return subCategoryMap[normalized] || null;
}

export async function parseCSV(csvBuffer: Buffer): Promise<ImportResult> {
  return new Promise((resolve) => {
    const results: ImportRow[] = [];
    const errors: ImportValidationError[] = [];
    const warnings: string[] = [];
    let headers: string[] = [];
    let fieldMapping: Record<string, string> = {};
    let rowNumber = 0;

    const stream = Readable.from(csvBuffer);
    
    stream
      .pipe(csv())
      .on('headers', (headerList: string[]) => {
        headers = headerList;
        fieldMapping = normalizeFieldName(headers);
        
        // Check for required fields
        const requiredFields = ['month', 'year', 'principle', 'subCategory', 'currentRating', 'importance'];
        const missingFields = requiredFields.filter(field => !fieldMapping[field]);
        
        if (missingFields.length > 0) {
          warnings.push(`Missing recommended columns: ${missingFields.join(', ')}`);
        }
      })
      .on('data', (row: Record<string, string>) => {
        rowNumber++;
        
        // Map fields using our field mapping
        const mappedRow: ImportRow = {};
        for (const [standardField, csvHeader] of Object.entries(fieldMapping)) {
          mappedRow[standardField as keyof ImportRow] = row[csvHeader]?.trim();
        }
        
        results.push(mappedRow);
      })
      .on('end', () => {
        // Process and validate the parsed data
        const assessments: ParsedAssessment[] = [];
        let validRows = 0;

        // Group rows by user and assessment period
        const assessmentGroups = new Map<string, ImportRow[]>();
        
        results.forEach((row, index) => {
          const rowNum = index + 2; // +2 because CSV rows start at 2 (after header)
          
          // Validate required fields
          if (!row.month || !row.year || !row.principle || !row.subCategory || 
              !row.currentRating || !row.importance) {
            errors.push({
              row: rowNum,
              field: 'required',
              value: '',
              message: 'Missing required fields: month, year, principle, subCategory, currentRating, importance'
            });
            return;
          }

          // Create a key for grouping assessments
          const userKey = row.userId || row.email || `${row.firstName}-${row.lastName}`;
          const assessmentKey = `${userKey}-${row.month}-${row.year}`;
          
          if (!assessmentGroups.has(assessmentKey)) {
            assessmentGroups.set(assessmentKey, []);
          }
          assessmentGroups.get(assessmentKey)!.push(row);
        });

        // Process each assessment group
        assessmentGroups.forEach((rows, assessmentKey) => {
          const firstRow = rows[0];
          const month = parseInt(firstRow.month!);
          const year = parseInt(firstRow.year!);
          
          // Validate month and year
          if (isNaN(month) || month < 1 || month > 12) {
            errors.push({
              row: 0,
              field: 'month',
              value: firstRow.month!,
              message: 'Month must be between 1 and 12'
            });
            return;
          }
          
          if (isNaN(year) || year < 2020 || year > new Date().getFullYear() + 1) {
            errors.push({
              row: 0,
              field: 'year',
              value: firstRow.year!,
              message: `Year must be between 2020 and ${new Date().getFullYear() + 1}`
            });
            return;
          }

          const assessment: ParsedAssessment = {
            userId: firstRow.userId,
            email: firstRow.email,
            firstName: firstRow.firstName,
            lastName: firstRow.lastName,
            month,
            year,
            teamId: firstRow.teamId,
            ratings: []
          };

          // Process ratings for this assessment
          rows.forEach((row, index) => {
            const rowNum = index + 2;
            
            const principle = validatePrinciple(row.principle!);
            if (!principle) {
              errors.push({
                row: rowNum,
                field: 'principle',
                value: row.principle!,
                message: `Invalid principle. Must be one of: ${VALID_PRINCIPLES.join(', ')}`
              });
              return;
            }

            const subCategory = validateSubCategory(row.subCategory!);
            if (!subCategory) {
              errors.push({
                row: rowNum,
                field: 'subCategory',
                value: row.subCategory!,
                message: `Invalid sub-category. Must be one of: ${VALID_SUB_CATEGORIES.join(', ')}`
              });
              return;
            }

            const currentRating = validateRating(row.currentRating!);
            if (!currentRating) {
              errors.push({
                row: rowNum,
                field: 'currentRating',
                value: row.currentRating!,
                message: 'Invalid current rating. Must be HIGH, MEDIUM, or LOW (or 3, 2, 1)'
              });
              return;
            }

            const importance = validateRating(row.importance!);
            if (!importance) {
              errors.push({
                row: rowNum,
                field: 'importance',
                value: row.importance!,
                message: 'Invalid importance rating. Must be HIGH, MEDIUM, or LOW (or 3, 2, 1)'
              });
              return;
            }

            // Calculate alignment automatically
            const alignment = calculateAlignment(currentRating, importance);

            assessment.ratings.push({
              principle,
              subCategory,
              currentRating,
              importance,
              alignment,
              improvementIdeas: row.improvementIdeas || undefined
            });

            validRows++;
          });

          if (assessment.ratings.length > 0) {
            assessments.push(assessment);
          }
        });

        resolve({
          success: errors.length === 0,
          assessments,
          errors,
          warnings,
          totalRows: results.length,
          validRows
        });
      })
      .on('error', (error) => {
        resolve({
          success: false,
          assessments: [],
          errors: [{
            row: 0,
            field: 'csv',
            value: '',
            message: `CSV parsing error: ${error.message}`
          }],
          warnings: [],
          totalRows: 0,
          validRows: 0
        });
      });
  });
}

export function generateSampleCSV(): string {
  const headers = [
    'email',
    'firstName', 
    'lastName',
    'month',
    'year',
    'teamId',
    'principle',
    'subCategory',
    'currentRating',
    'importance',
    'improvementIdeas'
  ];

  const sampleRows = [
    [
      'john.doe@company.com',
      'John',
      'Doe',
      '9',
      '2025',
      'sample-team-1',
      'BELONGING',
      'COMMUNITY',
      'HIGH',
      'HIGH',
      'Continue fostering team relationships'
    ],
    [
      'john.doe@company.com',
      'John',
      'Doe',
      '9',
      '2025',
      'sample-team-1',
      'BELONGING',
      'CONNECTION',
      'MEDIUM',
      'HIGH',
      'Build deeper connections with colleagues'
    ],
    [
      'john.doe@company.com',
      'John',
      'Doe',
      '9',
      '2025',
      'sample-team-1',
      'IMPROVEMENT',
      'PERSONAL_GROWTH',
      'HIGH',
      'HIGH',
      'Continue learning new technologies'
    ]
  ];

  return [headers.join(','), ...sampleRows.map(row => row.join(','))].join('\n');
}
