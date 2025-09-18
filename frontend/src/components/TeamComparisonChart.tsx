'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface TeamMember {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  ratings: Array<{
    principle: string;
    subCategory: string;
    currentRating: string;
    importance: string;
    alignment: string;
  }>;
}

interface TeamComparisonChartProps {
  members: TeamMember[];
  selectedPrinciple?: string;
  title?: string;
}

export default function TeamComparisonChart({ 
  members, 
  selectedPrinciple = 'BELONGING',
  title = 'Team Member Comparison'
}: TeamComparisonChartProps) {
  const getRatingValue = (rating: string) => {
    switch (rating) {
      case 'LOW': return 1;
      case 'MEDIUM': return 2;
      case 'HIGH': return 3;
      default: return 0;
    }
  };

  // Prepare chart data
  const chartData = members.map(member => {
    // Get ratings for the selected principle
    const principleRatings = member.ratings.filter(r => r.principle === selectedPrinciple);
    
    // Calculate averages for this member
    const avgCurrent = principleRatings.length > 0 
      ? principleRatings.reduce((sum, r) => sum + getRatingValue(r.currentRating), 0) / principleRatings.length
      : 0;
    const avgImportance = principleRatings.length > 0
      ? principleRatings.reduce((sum, r) => sum + getRatingValue(r.importance), 0) / principleRatings.length
      : 0;
    const avgAlignment = principleRatings.length > 0
      ? principleRatings.reduce((sum, r) => sum + getRatingValue(r.alignment), 0) / principleRatings.length
      : 0;

    return {
      name: `${member.user.firstName} ${member.user.lastName}`,
      current: Math.round(avgCurrent * 10) / 10,
      importance: Math.round(avgImportance * 10) / 10,
      alignment: Math.round(avgAlignment * 10) / 10
    };
  });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 dark:text-white">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value ? `${entry.value}/3` : 'N/A'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (members.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-400 text-4xl mb-2">👥</div>
          <p className="text-gray-500 dark:text-gray-400">No team member data available</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">Team members need to complete assessments to see comparisons</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-80">
      {title && (
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 text-center">
          {title}
        </h3>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
          <XAxis 
            dataKey="name" 
            className="text-xs fill-gray-600 dark:fill-gray-400"
            angle={-45}
            textAnchor="end"
            height={80}
            interval={0}
          />
          <YAxis 
            domain={[0, 3]} 
            className="text-xs fill-gray-600 dark:fill-gray-400"
            tickFormatter={(value) => value === 1 ? 'Low' : value === 2 ? 'Med' : value === 3 ? 'High' : ''}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            wrapperStyle={{ 
              fontSize: '12px',
              paddingTop: '10px'
            }}
          />
          <Bar
            dataKey="current"
            fill="#3B82F6"
            name="Current Rating"
            radius={[2, 2, 0, 0]}
          />
          <Bar
            dataKey="importance"
            fill="#10B981"
            name="Importance"
            radius={[2, 2, 0, 0]}
          />
          <Bar
            dataKey="alignment"
            fill="#F59E0B"
            name="Alignment"
            radius={[2, 2, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
