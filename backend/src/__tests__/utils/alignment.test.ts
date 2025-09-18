import { calculateAlignment } from '../../utils/alignment';
import { RatingLevel } from '@prisma/client';

describe('Alignment Calculation', () => {
  describe('calculateAlignment', () => {
    it('should return HIGH alignment when current rating meets or exceeds importance', () => {
      expect(calculateAlignment(RatingLevel.HIGH, RatingLevel.HIGH)).toBe(RatingLevel.HIGH);
      expect(calculateAlignment(RatingLevel.HIGH, RatingLevel.MEDIUM)).toBe(RatingLevel.HIGH);
      expect(calculateAlignment(RatingLevel.HIGH, RatingLevel.LOW)).toBe(RatingLevel.HIGH);
      expect(calculateAlignment(RatingLevel.MEDIUM, RatingLevel.MEDIUM)).toBe(RatingLevel.HIGH);
      expect(calculateAlignment(RatingLevel.MEDIUM, RatingLevel.LOW)).toBe(RatingLevel.HIGH);
      expect(calculateAlignment(RatingLevel.LOW, RatingLevel.LOW)).toBe(RatingLevel.HIGH);
    });

    it('should return MEDIUM alignment when current rating is one level below importance', () => {
      expect(calculateAlignment(RatingLevel.MEDIUM, RatingLevel.HIGH)).toBe(RatingLevel.MEDIUM);
      expect(calculateAlignment(RatingLevel.LOW, RatingLevel.MEDIUM)).toBe(RatingLevel.MEDIUM);
    });

    it('should return LOW alignment when current rating is two levels below importance', () => {
      expect(calculateAlignment(RatingLevel.LOW, RatingLevel.HIGH)).toBe(RatingLevel.LOW);
    });
  });
});
