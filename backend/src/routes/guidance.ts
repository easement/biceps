import express from 'express';
import prisma from '../utils/database';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// Get all guidance content
router.get('/', authenticateToken, async (req, res) => {
  try {
    const guidance = await prisma.guidance.findMany({
      orderBy: { principle: 'asc' }
    });

    res.json({
      guidance,
      count: guidance.length
    });
  } catch (error) {
    console.error('Error fetching guidance:', error);
    res.status(500).json({
      error: 'Failed to fetch guidance',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get guidance for a specific BICEPS principle
router.get('/:principle', authenticateToken, async (req, res) => {
  try {
    const { principle } = req.params;

    // Validate principle
    const validPrinciples = ['BELONGING', 'IMPROVEMENT', 'CHOICE', 'EQUALITY', 'PREDICTABILITY', 'SIGNIFICANCE'];
    if (!validPrinciples.includes(principle.toUpperCase())) {
      return res.status(400).json({
        error: 'Invalid principle',
        message: 'Principle must be one of: BELONGING, IMPROVEMENT, CHOICE, EQUALITY, PREDICTABILITY, SIGNIFICANCE'
      });
    }

    const guidance = await prisma.guidance.findMany({
      where: {
        principle: principle.toUpperCase() as any
      }
    });

    if (!guidance || guidance.length === 0) {
      return res.status(404).json({
        error: 'Guidance not found',
        message: `Guidance not found for principle: ${principle}`
      });
    }

    res.json({ guidance });
  } catch (error) {
    console.error('Error fetching guidance:', error);
    res.status(500).json({
      error: 'Failed to fetch guidance',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get BICEPS principles overview (Paloma Medina's authentic model)
router.get('/principles/overview', authenticateToken, async (req, res) => {
  try {
    const principles = [
      {
        principle: 'BELONGING',
        name: 'Belonging',
        description: 'Community, connection, and feeling part of a group',
        color: 'blue',
        icon: '🤝',
        subCategories: [
          { key: 'COMMUNITY', name: 'Community', description: 'Feeling of friendship and closeness with a group' },
          { key: 'COMMUNITY_WELLBEING', name: 'Community Well-being', description: 'People are cared for, the whole group feels happy and healthy' },
          { key: 'CONNECTION', name: 'Connection', description: 'Feeling kinship and mutual understanding with another person' }
        ]
      },
      {
        principle: 'IMPROVEMENT',
        name: 'Improvement/Progress',
        description: 'Growth, learning, and making progress toward meaningful goals',
        color: 'green',
        icon: '📈',
        subCategories: [
          { key: 'PROGRESS_TOWARDS_PURPOSE', name: 'Progress Towards Purpose', description: 'Making progress towards an important goal for the company, team, or career' },
          { key: 'IMPROVING_LIVES_OF_OTHERS', name: 'Improving Lives of Others', description: 'Seeing how your work helps improve things for others' },
          { key: 'PERSONAL_GROWTH', name: 'Personal Growth', description: 'Learning and seeing fast growth in skills that matter to you' }
        ]
      },
      {
        principle: 'CHOICE',
        name: 'Choice',
        description: 'Autonomy, flexibility, and control over your work',
        color: 'yellow',
        icon: '🎯',
        subCategories: [
          { key: 'CHOICE_FLEXIBILITY', name: 'Choice/Flexibility', description: 'Having flexibility and control over key parts of your world' },
          { key: 'AUTONOMY', name: 'Autonomy', description: 'Clear ownership over a domain where you can act without asking permission' },
          { key: 'DECISION_MAKING', name: 'Decision-making', description: 'The ability to make decisions about things that matter to you' }
        ]
      },
      {
        principle: 'EQUALITY',
        name: 'Equality/Fairness',
        description: 'Fair treatment, equal access, and equitable relationships',
        color: 'purple',
        icon: '⚖️',
        subCategories: [
          { key: 'ACCESS_TO_RESOURCES', name: 'Access to Resources', description: 'Fair and equitable access to money, time, space, and other resources' },
          { key: 'ACCESS_TO_INFORMATION', name: 'Access to Information', description: 'All people have access to information that is relevant to them' },
          { key: 'EQUAL_RECIPROCITY', name: 'Equal Reciprocity', description: 'You support each other equally' },
          { key: 'FAIR_DECISIONS', name: 'Fair Decisions', description: 'Decisions are fair and everyone is treated as equally important' }
        ]
      },
      {
        principle: 'PREDICTABILITY',
        name: 'Predictability',
        description: 'Certainty, consistency, and ability to plan ahead',
        color: 'red',
        icon: '🔮',
        subCategories: [
          { key: 'RESOURCES_CERTAINTY', name: 'Resources Certainty', description: 'Enough certainty about resources so you can focus on your job' },
          { key: 'TIME_CERTAINTY', name: 'Time Certainty', description: 'Certainty about when things will occur and when you can prepare' },
          { key: 'FUTURE_CHALLENGES', name: 'Future Challenges', description: 'You can anticipate and prepare for future challenges' },
          { key: 'DIRECTION_CONSISTENCY', name: 'Direction Consistency', description: 'Goals and strategy stay consistent and don\'t change too often' }
        ]
      },
      {
        principle: 'SIGNIFICANCE',
        name: 'Significance',
        description: 'Status, visibility, and recognition of your contributions',
        color: 'indigo',
        icon: '⭐',
        subCategories: [
          { key: 'STATUS', name: 'Status', description: 'You hold a title/role that honors your worth among peers' },
          { key: 'VISIBILITY', name: 'Visibility', description: 'Your work is highly visible to people that matter' },
          { key: 'RECOGNITION', name: 'Recognition', description: 'Your work is recognized and appreciated in ways that feel good' }
        ]
      }
    ];

    res.json({ principles });
  } catch (error) {
    console.error('Error fetching principles overview:', error);
    res.status(500).json({
      error: 'Failed to fetch principles overview',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get rating scale information
router.get('/rating-scales/info', authenticateToken, async (req, res) => {
  try {
    const ratingScales = {
      currentRating: {
        name: 'Current Rating',
        description: 'How well you are currently performing in this area',
        levels: [
          {
            level: 'LOW',
            name: 'Low',
            description: 'Needs significant improvement',
            color: 'red',
            score: 1
          },
          {
            level: 'MEDIUM',
            name: 'Medium',
            description: 'Adequate performance with room for improvement',
            color: 'yellow',
            score: 2
          },
          {
            level: 'HIGH',
            name: 'High',
            description: 'Strong performance in this area',
            color: 'green',
            score: 3
          }
        ]
      },
      importance: {
        name: 'Importance',
        description: 'How important this principle is to your role and success',
        levels: [
          {
            level: 'LOW',
            name: 'Low',
            description: 'Not very important for my role',
            color: 'gray',
            score: 1
          },
          {
            level: 'MEDIUM',
            name: 'Medium',
            description: 'Moderately important for my role',
            color: 'blue',
            score: 2
          },
          {
            level: 'HIGH',
            name: 'High',
            description: 'Very important for my role and success',
            color: 'purple',
            score: 3
          }
        ]
      },
      alignment: {
        name: 'Alignment',
        description: 'How well your current approach aligns with this principle',
        levels: [
          {
            level: 'LOW',
            name: 'Low',
            description: 'My approach is not aligned with this principle',
            color: 'red',
            score: 1
          },
          {
            level: 'MEDIUM',
            name: 'Medium',
            description: 'My approach is partially aligned',
            color: 'yellow',
            score: 2
          },
          {
            level: 'HIGH',
            name: 'High',
            description: 'My approach is well aligned with this principle',
            color: 'green',
            score: 3
          }
        ]
      }
    };

    res.json({ ratingScales });
  } catch (error) {
    console.error('Error fetching rating scales info:', error);
    res.status(500).json({
      error: 'Failed to fetch rating scales information',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
