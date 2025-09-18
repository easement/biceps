import { PrismaClient, BicepsPrinciple, BicepsSubCategory, RatingLevel, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { calculateAlignment } from '../src/utils/alignment';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding with authentic BICEPS model...');

  // Create guidance content for each BICEPS principle and sub-category
  const guidanceData = [
    // BELONGING
    {
      principle: BicepsPrinciple.BELONGING,
      subCategory: BicepsSubCategory.COMMUNITY,
      title: 'Community',
      description: 'A feeling of friendship and closeness with a group, or being part of a tight community of any size.',
      examples: [
        'Regular team social activities and bonding',
        'Shared experiences and inside jokes',
        'Feeling welcomed and included in group discussions',
        'Having people you can rely on at work'
      ],
      tips: [
        'Participate actively in team activities',
        'Create opportunities for informal interactions',
        'Be inclusive and welcoming to new team members',
        'Share personal interests and find common ground'
      ]
    },
    {
      principle: BicepsPrinciple.BELONGING,
      subCategory: BicepsSubCategory.COMMUNITY_WELLBEING,
      title: 'Community Well-being',
      description: 'People are cared for, the whole group feels happy and healthy.',
      examples: [
        'Team members support each other during difficult times',
        'Mental health and wellness are prioritized',
        'Work-life balance is respected across the team',
        'People feel safe to express concerns'
      ],
      tips: [
        'Check in regularly with team members',
        'Advocate for healthy work practices',
        'Create psychological safety in your team',
        'Support colleagues during challenging periods'
      ]
    },
    {
      principle: BicepsPrinciple.BELONGING,
      subCategory: BicepsSubCategory.CONNECTION,
      title: 'Connection',
      description: 'Feeling kinship and mutual understanding with another person.',
      examples: [
        'Deep one-on-one relationships with colleagues',
        'Mentorship relationships',
        'Understanding and being understood by others',
        'Sharing values and perspectives with team members'
      ],
      tips: [
        'Invest in building deeper relationships',
        'Practice active listening and empathy',
        'Share your authentic self with others',
        'Seek to understand different perspectives'
      ]
    },

    // IMPROVEMENT/PROGRESS
    {
      principle: BicepsPrinciple.IMPROVEMENT,
      subCategory: BicepsSubCategory.PROGRESS_TOWARDS_PURPOSE,
      title: 'Progress Towards Purpose',
      description: 'You are helping make progress towards an important goal for the company, your team or your own career/life.',
      examples: [
        'Contributing to meaningful company objectives',
        'Advancing your career goals through your work',
        'Making progress on projects that matter',
        'Seeing tangible results from your efforts'
      ],
      tips: [
        'Align your work with larger organizational goals',
        'Set clear personal development objectives',
        'Track and celebrate progress milestones',
        'Connect daily tasks to bigger purposes'
      ]
    },
    {
      principle: BicepsPrinciple.IMPROVEMENT,
      subCategory: BicepsSubCategory.IMPROVING_LIVES_OF_OTHERS,
      title: 'Improving Lives of Others',
      description: 'You see how your work helps improve things for others.',
      examples: [
        'Customer feedback showing positive impact',
        'Helping colleagues solve problems',
        'Contributing to products that benefit users',
        'Mentoring and developing others'
      ],
      tips: [
        'Seek feedback on how your work impacts others',
        'Look for opportunities to help colleagues',
        'Connect with end users of your work',
        'Volunteer for projects that benefit others'
      ]
    },
    {
      principle: BicepsPrinciple.IMPROVEMENT,
      subCategory: BicepsSubCategory.PERSONAL_GROWTH,
      title: 'Personal Growth',
      description: 'Learning/seeing fast growth in yourself in skills that matter to you.',
      examples: [
        'Acquiring new technical skills',
        'Developing leadership capabilities',
        'Improving communication abilities',
        'Expanding your knowledge base'
      ],
      tips: [
        'Set specific learning goals',
        'Seek challenging assignments',
        'Ask for feedback regularly',
        'Invest time in continuous learning'
      ]
    },

    // CHOICE
    {
      principle: BicepsPrinciple.CHOICE,
      subCategory: BicepsSubCategory.CHOICE_FLEXIBILITY,
      title: 'Choice/Flexibility',
      description: 'Having flexibility, the chance to have more control over key parts of your world.',
      examples: [
        'Flexible work hours and location',
        'Choice in how to approach problems',
        'Options for career development paths',
        'Ability to influence your work environment'
      ],
      tips: [
        'Advocate for flexible work arrangements',
        'Propose alternative solutions to problems',
        'Take initiative in shaping your role',
        'Communicate your preferences clearly'
      ]
    },
    {
      principle: BicepsPrinciple.CHOICE,
      subCategory: BicepsSubCategory.AUTONOMY,
      title: 'Autonomy',
      description: 'Having clear ownership over a domain where you can do as you wish, without asking for permission.',
      examples: [
        'Owning specific projects or areas',
        'Making decisions within your expertise',
        'Having creative freedom in your work',
        'Being trusted to work independently'
      ],
      tips: [
        'Demonstrate reliability to earn more autonomy',
        'Clearly define your areas of ownership',
        'Communicate boundaries and expectations',
        'Take responsibility for your decisions'
      ]
    },
    {
      principle: BicepsPrinciple.CHOICE,
      subCategory: BicepsSubCategory.DECISION_MAKING,
      title: 'Decision-making',
      description: 'The ability to make decisions about the things that matter to you.',
      examples: [
        'Having input on team processes',
        'Participating in strategic decisions',
        'Choosing your tools and methods',
        'Influencing project direction'
      ],
      tips: [
        'Speak up in decision-making processes',
        'Prepare well-reasoned recommendations',
        'Seek opportunities to lead decisions',
        'Build credibility through good judgment'
      ]
    },

    // EQUALITY/FAIRNESS
    {
      principle: BicepsPrinciple.EQUALITY,
      subCategory: BicepsSubCategory.ACCESS_TO_RESOURCES,
      title: 'Access to Resources',
      description: 'Access to resources (money, time, space, etc) feels fair/equitable.',
      examples: [
        'Fair allocation of budget and tools',
        'Equal access to training opportunities',
        'Equitable workload distribution',
        'Fair compensation and benefits'
      ],
      tips: [
        'Advocate for fair resource allocation',
        'Share resources generously with colleagues',
        'Speak up about inequitable situations',
        'Support fair distribution practices'
      ]
    },
    {
      principle: BicepsPrinciple.EQUALITY,
      subCategory: BicepsSubCategory.ACCESS_TO_INFORMATION,
      title: 'Access to Information',
      description: 'All groups/people have access to information that is relevant to them.',
      examples: [
        'Transparent communication from leadership',
        'Equal access to company updates',
        'Sharing of relevant project information',
        'Open documentation and knowledge sharing'
      ],
      tips: [
        'Share information proactively',
        'Ask for transparency when information is lacking',
        'Document and share your knowledge',
        'Ensure all team members are informed'
      ]
    },
    {
      principle: BicepsPrinciple.EQUALITY,
      subCategory: BicepsSubCategory.EQUAL_RECIPROCITY,
      title: 'Equal Reciprocity',
      description: 'You support each other equally.',
      examples: [
        'Mutual help and collaboration',
        'Balanced give-and-take relationships',
        'Everyone contributing fairly to team efforts',
        'Shared responsibility for team success'
      ],
      tips: [
        'Offer help before being asked',
        'Be generous with your time and expertise',
        'Ensure contributions are balanced',
        'Recognize and appreciate others\' efforts'
      ]
    },
    {
      principle: BicepsPrinciple.EQUALITY,
      subCategory: BicepsSubCategory.FAIR_DECISIONS,
      title: 'Fair Decisions',
      description: 'Decisions are fair and everyone is treated as equally important.',
      examples: [
        'Unbiased decision-making processes',
        'Equal consideration of all viewpoints',
        'Fair evaluation and promotion practices',
        'Consistent application of policies'
      ],
      tips: [
        'Advocate for fair processes',
        'Challenge biased decisions respectfully',
        'Ensure all voices are heard',
        'Apply standards consistently'
      ]
    },

    // PREDICTABILITY
    {
      principle: BicepsPrinciple.PREDICTABILITY,
      subCategory: BicepsSubCategory.RESOURCES_CERTAINTY,
      title: 'Resources Certainty',
      description: 'There\'s enough certainty about resources (money, personnel hours, space) so you can focus on your job or goals.',
      examples: [
        'Stable budget allocations',
        'Predictable staffing levels',
        'Consistent access to tools and space',
        'Clear resource planning'
      ],
      tips: [
        'Plan and communicate resource needs clearly',
        'Build contingency plans for resource changes',
        'Advocate for stable resource allocation',
        'Use resources efficiently to maintain trust'
      ]
    },
    {
      principle: BicepsPrinciple.PREDICTABILITY,
      subCategory: BicepsSubCategory.TIME_CERTAINTY,
      title: 'Time Certainty',
      description: 'There\'s certainty about when things will occur/when you can prepare for them.',
      examples: [
        'Consistent meeting schedules',
        'Predictable project timelines',
        'Advance notice of changes',
        'Regular communication cadence'
      ],
      tips: [
        'Communicate timelines clearly',
        'Give advance notice of changes',
        'Establish regular rhythms and routines',
        'Plan and share schedules proactively'
      ]
    },
    {
      principle: BicepsPrinciple.PREDICTABILITY,
      subCategory: BicepsSubCategory.FUTURE_CHALLENGES,
      title: 'Future Challenges',
      description: 'You can anticipate and thus can prepare for future challenges.',
      examples: [
        'Clear roadmaps and planning',
        'Risk assessment and mitigation',
        'Preparation for known challenges',
        'Scenario planning and contingencies'
      ],
      tips: [
        'Engage in strategic planning',
        'Identify and prepare for risks',
        'Share insights about potential challenges',
        'Build skills for anticipated needs'
      ]
    },
    {
      principle: BicepsPrinciple.PREDICTABILITY,
      subCategory: BicepsSubCategory.DIRECTION_CONSISTENCY,
      title: 'Direction Consistency',
      description: 'Goals, strategy, and direction stay consistent and don\'t change too often/fast.',
      examples: [
        'Stable strategic direction',
        'Consistent team goals',
        'Predictable organizational changes',
        'Clear long-term vision'
      ],
      tips: [
        'Advocate for clear, consistent direction',
        'Help maintain focus on core objectives',
        'Communicate the impact of frequent changes',
        'Support strategic consistency'
      ]
    },

    // SIGNIFICANCE
    {
      principle: BicepsPrinciple.SIGNIFICANCE,
      subCategory: BicepsSubCategory.STATUS,
      title: 'Status',
      description: 'You hold a title/role that honors your worth among your peers/your industry.',
      examples: [
        'Appropriate job title reflecting your contributions',
        'Recognition of your expertise and skills',
        'Respect from peers and colleagues',
        'Professional standing in your field'
      ],
      tips: [
        'Communicate your achievements clearly',
        'Seek roles that match your capabilities',
        'Build your professional reputation',
        'Advocate for appropriate recognition'
      ]
    },
    {
      principle: BicepsPrinciple.SIGNIFICANCE,
      subCategory: BicepsSubCategory.VISIBILITY,
      title: 'Visibility',
      description: 'Your work is highly visible to people that matter.',
      examples: [
        'Presenting to leadership and stakeholders',
        'Having your work showcased and shared',
        'Being included in important meetings',
        'Your contributions being widely known'
      ],
      tips: [
        'Share your work and achievements proactively',
        'Volunteer for high-visibility projects',
        'Communicate your impact clearly',
        'Build relationships with key stakeholders'
      ]
    },
    {
      principle: BicepsPrinciple.SIGNIFICANCE,
      subCategory: BicepsSubCategory.RECOGNITION,
      title: 'Recognition',
      description: 'Your work is recognized and appreciated in ways that feel good.',
      examples: [
        'Public acknowledgment of your contributions',
        'Awards, bonuses, or other forms of recognition',
        'Positive feedback from colleagues and managers',
        'Being thanked for your efforts'
      ],
      tips: [
        'Document and share your achievements',
        'Recognize others to build a culture of appreciation',
        'Ask for feedback on your contributions',
        'Celebrate successes with your team'
      ]
    }
  ];

  // Create guidance records
  for (const guidance of guidanceData) {
    await prisma.guidance.upsert({
      where: { 
        principle_subCategory: {
          principle: guidance.principle,
          subCategory: guidance.subCategory
        }
      },
      update: guidance,
      create: guidance,
    });
  }

  console.log('✅ Authentic BICEPS guidance content created');

  // Create sample users
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@biceps.local' },
    update: {},
    create: {
      email: 'admin@biceps.local',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN,
    },
  });

  const managerUser = await prisma.user.upsert({
    where: { email: 'manager@biceps.local' },
    update: {},
    create: {
      email: 'manager@biceps.local',
      password: hashedPassword,
      firstName: 'Manager',
      lastName: 'User',
      role: UserRole.MANAGER,
    },
  });

  const individualUser = await prisma.user.upsert({
    where: { email: 'user@biceps.local' },
    update: {},
    create: {
      email: 'user@biceps.local',
      password: hashedPassword,
      firstName: 'Individual',
      lastName: 'User',
      role: UserRole.INDIVIDUAL,
    },
  });

  console.log('✅ Sample users created');

  // Create a sample team
  const team = await prisma.team.upsert({
    where: { id: 'sample-team-1' },
    update: {},
    create: {
      id: 'sample-team-1',
      name: 'Development Team',
      description: 'Software development and engineering team',
      managerId: managerUser.id,
    },
  });

  // Add individual user to the team
  await prisma.teamMembership.upsert({
    where: {
      userId_teamId: {
        userId: individualUser.id,
        teamId: team.id,
      },
    },
    update: {},
    create: {
      userId: individualUser.id,
      teamId: team.id,
    },
  });

  console.log('✅ Sample team and membership created');

  // Create a sample assessment for the individual user
  const currentDate = new Date();
  const assessment = await prisma.assessment.upsert({
    where: {
      userId_month_year: {
        userId: individualUser.id,
        month: currentDate.getMonth() + 1,
        year: currentDate.getFullYear(),
      },
    },
    update: {},
    create: {
      userId: individualUser.id,
      teamId: team.id,
      month: currentDate.getMonth() + 1,
      year: currentDate.getFullYear(),
    },
  });

  console.log('✅ Sample assessment created');

  // Create sample BICEPS ratings for all sub-categories (no description field)
  const sampleRatings = [
    // BELONGING
    { principle: BicepsPrinciple.BELONGING, subCategory: BicepsSubCategory.COMMUNITY, currentRating: RatingLevel.HIGH, importance: RatingLevel.HIGH, improvementIdeas: 'Continue fostering team relationships' },
    { principle: BicepsPrinciple.BELONGING, subCategory: BicepsSubCategory.COMMUNITY_WELLBEING, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Advocate for better work-life balance' },
    { principle: BicepsPrinciple.BELONGING, subCategory: BicepsSubCategory.CONNECTION, currentRating: RatingLevel.HIGH, importance: RatingLevel.MEDIUM, improvementIdeas: 'Continue building deeper connections' },

    // IMPROVEMENT
    { principle: BicepsPrinciple.IMPROVEMENT, subCategory: BicepsSubCategory.PROGRESS_TOWARDS_PURPOSE, currentRating: RatingLevel.HIGH, importance: RatingLevel.HIGH, improvementIdeas: 'Set more ambitious goals' },
    { principle: BicepsPrinciple.IMPROVEMENT, subCategory: BicepsSubCategory.IMPROVING_LIVES_OF_OTHERS, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Seek more direct user feedback' },
    { principle: BicepsPrinciple.IMPROVEMENT, subCategory: BicepsSubCategory.PERSONAL_GROWTH, currentRating: RatingLevel.HIGH, importance: RatingLevel.HIGH, improvementIdeas: 'Set structured learning goals' },

    // CHOICE
    { principle: BicepsPrinciple.CHOICE, subCategory: BicepsSubCategory.CHOICE_FLEXIBILITY, currentRating: RatingLevel.HIGH, importance: RatingLevel.MEDIUM, improvementIdeas: 'Continue advocating for flexibility' },
    { principle: BicepsPrinciple.CHOICE, subCategory: BicepsSubCategory.AUTONOMY, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Seek more ownership opportunities' },
    { principle: BicepsPrinciple.CHOICE, subCategory: BicepsSubCategory.DECISION_MAKING, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Speak up more in meetings' },

    // EQUALITY
    { principle: BicepsPrinciple.EQUALITY, subCategory: BicepsSubCategory.ACCESS_TO_RESOURCES, currentRating: RatingLevel.HIGH, importance: RatingLevel.HIGH, improvementIdeas: 'Continue advocating for team resources' },
    { principle: BicepsPrinciple.EQUALITY, subCategory: BicepsSubCategory.ACCESS_TO_INFORMATION, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Ask for more transparency' },
    { principle: BicepsPrinciple.EQUALITY, subCategory: BicepsSubCategory.EQUAL_RECIPROCITY, currentRating: RatingLevel.HIGH, importance: RatingLevel.MEDIUM, improvementIdeas: 'Continue being generous while ensuring balance' },
    { principle: BicepsPrinciple.EQUALITY, subCategory: BicepsSubCategory.FAIR_DECISIONS, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Advocate for transparent decision-making' },

    // PREDICTABILITY
    { principle: BicepsPrinciple.PREDICTABILITY, subCategory: BicepsSubCategory.RESOURCES_CERTAINTY, currentRating: RatingLevel.HIGH, importance: RatingLevel.HIGH, improvementIdeas: 'Continue good resource planning' },
    { principle: BicepsPrinciple.PREDICTABILITY, subCategory: BicepsSubCategory.TIME_CERTAINTY, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Improve timeline communication' },
    { principle: BicepsPrinciple.PREDICTABILITY, subCategory: BicepsSubCategory.FUTURE_CHALLENGES, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.MEDIUM, improvementIdeas: 'Improve scenario planning skills' },
    { principle: BicepsPrinciple.PREDICTABILITY, subCategory: BicepsSubCategory.DIRECTION_CONSISTENCY, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Advocate for strategic consistency' },

    // SIGNIFICANCE
    { principle: BicepsPrinciple.SIGNIFICANCE, subCategory: BicepsSubCategory.STATUS, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.MEDIUM, improvementIdeas: 'Continue building expertise' },
    { principle: BicepsPrinciple.SIGNIFICANCE, subCategory: BicepsSubCategory.VISIBILITY, currentRating: RatingLevel.MEDIUM, importance: RatingLevel.HIGH, improvementIdeas: 'Seek high-visibility projects' },
    { principle: BicepsPrinciple.SIGNIFICANCE, subCategory: BicepsSubCategory.RECOGNITION, currentRating: RatingLevel.HIGH, importance: RatingLevel.HIGH, improvementIdeas: 'Continue excellent work and help others' }
  ];

  for (const rating of sampleRatings) {
    const calculatedAlignment = calculateAlignment(rating.currentRating, rating.importance);
    await prisma.bicepsRating.upsert({
      where: {
        assessmentId_principle_subCategory: {
          assessmentId: assessment.id,
          principle: rating.principle,
          subCategory: rating.subCategory,
        },
      },
      update: {
        ...rating,
        alignment: calculatedAlignment,
      },
      create: {
        assessmentId: assessment.id,
        ...rating,
        alignment: calculatedAlignment,
      },
    });
  }

  console.log('✅ Sample BICEPS ratings created with authentic model');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Sample accounts created:');
  console.log('   Admin: admin@biceps.local / admin123');
  console.log('   Manager: manager@biceps.local / admin123');
  console.log('   Individual: user@biceps.local / admin123');
  console.log('\n🎯 BICEPS Model: Based on Paloma Medina\'s authentic framework');
  console.log('   Reference: https://www.palomamedina.com/biceps/');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });