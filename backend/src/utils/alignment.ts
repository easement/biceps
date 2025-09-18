import { RatingLevel } from '@prisma/client';

/**
 * Calculate alignment based on current rating vs importance
 * 
 * Rules:
 * - If current rating is 2+ levels below importance: SEVERELY_OUT_OF_ALIGNMENT
 * - If current rating is 1 level below importance: OUT_OF_ALIGNMENT  
 * - If current rating meets or exceeds importance: IN_ALIGNMENT
 */
export function calculateAlignment(currentRating: RatingLevel, importance: RatingLevel): RatingLevel {
  const ratingValues = {
    LOW: 1,
    MEDIUM: 2,
    HIGH: 3
  };

  const currentValue = ratingValues[currentRating];
  const importanceValue = ratingValues[importance];
  const difference = currentValue - importanceValue;

  if (difference <= -2) {
    // Current rating is 2+ levels below importance (e.g., LOW current, HIGH importance)
    return RatingLevel.LOW; // Severely out of alignment
  } else if (difference === -1) {
    // Current rating is 1 level below importance (e.g., MEDIUM current, HIGH importance)
    return RatingLevel.MEDIUM; // Out of alignment
  } else {
    // Current rating meets or exceeds importance
    return RatingLevel.HIGH; // In alignment
  }
}

/**
 * Get a human-readable description of the alignment
 */
export function getAlignmentDescription(alignment: RatingLevel): string {
  switch (alignment) {
    case RatingLevel.LOW:
      return 'Severely out of alignment - significant gap between current state and importance';
    case RatingLevel.MEDIUM:
      return 'Out of alignment - some gap between current state and importance';
    case RatingLevel.HIGH:
      return 'In alignment - current state meets or exceeds importance level';
    default:
      return 'Unknown alignment';
  }
}
