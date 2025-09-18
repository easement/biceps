import { parseCSV, generateSampleCSV } from '../../utils/csvImport';

describe('CSV Import Utilities', () => {
  describe('generateSampleCSV', () => {
    it('should generate valid CSV template', () => {
      const csv = generateSampleCSV();
      
      expect(csv).toContain('email,firstName,lastName,month,year');
      expect(csv).toContain('john.doe@company.com');
      expect(csv).toContain('BELONGING,COMMUNITY');
      expect(csv).toContain('HIGH,HIGH');
    });
  });

  describe('parseCSV', () => {
    it('should parse valid CSV data correctly', async () => {
      const csvData = `email,firstName,lastName,month,year,teamId,principle,subCategory,currentRating,importance,improvementIdeas
john.doe@company.com,John,Doe,9,2025,team-1,BELONGING,COMMUNITY,HIGH,HIGH,Keep it up
john.doe@company.com,John,Doe,9,2025,team-1,BELONGING,CONNECTION,MEDIUM,HIGH,Improve connections`;

      const buffer = Buffer.from(csvData);
      const result = await parseCSV(buffer);

      expect(result.success).toBe(true);
      expect(result.assessments).toHaveLength(1);
      expect(result.assessments[0].ratings).toHaveLength(2);
      expect(result.assessments[0].email).toBe('john.doe@company.com');
      expect(result.assessments[0].month).toBe(9);
      expect(result.assessments[0].year).toBe(2025);
    });

    it('should handle validation errors correctly', async () => {
      const csvData = `email,firstName,lastName,month,year,principle,subCategory,currentRating,importance
invalid-email,John,Doe,13,2019,INVALID_PRINCIPLE,INVALID_CATEGORY,INVALID_RATING,INVALID_IMPORTANCE`;

      const buffer = Buffer.from(csvData);
      const result = await parseCSV(buffer);

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.assessments).toHaveLength(0);
    });

    it('should handle missing required fields', async () => {
      const csvData = `email,firstName
john.doe@company.com,John`;

      const buffer = Buffer.from(csvData);
      const result = await parseCSV(buffer);

      expect(result.success).toBe(false);
      expect(result.warnings[0]).toContain('Missing recommended columns');
    });
  });
});
