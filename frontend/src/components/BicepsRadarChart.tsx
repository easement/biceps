'use client';

import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Legend } from 'recharts';

interface BicepsRating {
  principle: string;
  subCategory: string;
  currentRating: string;
  importance: string;
  alignment: string; // Calculated by backend
}

interface BicepsRadarChartProps {
  ratings: BicepsRating[];
  title?: string;
  showLegend?: boolean;
}

export default function BicepsRadarChart({ ratings, title = 'BICEPS Assessment', showLegend = true }: BicepsRadarChartProps) {
  const getRatingValue = (rating: string) => {
    switch (rating) {
      case 'LOW': return 1;
      case 'MEDIUM': return 2;
      case 'HIGH': return 3;
      default: return 0;
    }
  };

  const getPrincipleName = (principle: string) => {
    switch (principle) {
      case 'BELONGING': return 'Belonging';
      case 'IMPROVEMENT': return 'Improvement';
      case 'CHOICE': return 'Choice';
      case 'EQUALITY': return 'Equality';
      case 'PREDICTABILITY': return 'Predictability';
      case 'SIGNIFICANCE': return 'Significance';
      default: return principle;
    }
  };

  // Group ratings by principle and calculate averages
  const principleGroups = ratings.reduce((acc, rating) => {
    const principle = rating.principle;
    if (!acc[principle]) {
      acc[principle] = {
        currentRatings: [],
        importanceRatings: [],
        alignmentRatings: []
      };
    }
    acc[principle].currentRatings.push(getRatingValue(rating.currentRating));
    acc[principle].importanceRatings.push(getRatingValue(rating.importance));
    acc[principle].alignmentRatings.push(getRatingValue(rating.alignment));
    return acc;
  }, {} as Record<string, { currentRatings: number[], importanceRatings: number[], alignmentRatings: number[] }>);

  const calculateAverage = (values: number[]) => {
    return values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
  };

  const chartData = Object.entries(principleGroups).map(([principle, data]) => ({
    principle: getPrincipleName(principle),
    current: Math.round(calculateAverage(data.currentRatings) * 10) / 10,
    importance: Math.round(calculateAverage(data.importanceRatings) * 10) / 10,
    alignment: Math.round(calculateAverage(data.alignmentRatings) * 10) / 10,
  }));

  // Sort by principle order (BICEPS)
  const principleOrder = ['Belonging', 'Improvement', 'Choice', 'Equality', 'Predictability', 'Significance'];
  const sortedChartData = chartData.sort((a, b) => {
    return principleOrder.indexOf(a.principle) - principleOrder.indexOf(b.principle);
  });

  return (
    <div className="w-full h-96">
      {title && (
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 text-center">
          {title}
        </h3>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={sortedChartData}>
          <PolarGrid className="stroke-gray-200 dark:stroke-gray-700" />
          <PolarAngleAxis 
            dataKey="principle" 
            className="text-xs fill-gray-600 dark:fill-gray-400"
          />
          <PolarRadiusAxis 
            angle={90} 
            domain={[0, 3]} 
            tick={{ fontSize: 10 }}
            className="text-xs fill-gray-500 dark:fill-gray-500"
          />
          <Radar
            name="Current Rating"
            dataKey="current"
            stroke="#3B82F6"
            fill="#3B82F6"
            fillOpacity={0.3}
            strokeWidth={2}
          />
          <Radar
            name="Importance"
            dataKey="importance"
            stroke="#10B981"
            fill="#10B981"
            fillOpacity={0.2}
            strokeWidth={2}
          />
          <Radar
            name="Alignment"
            dataKey="alignment"
            stroke="#F59E0B"
            fill="#F59E0B"
            fillOpacity={0.2}
            strokeWidth={2}
          />
          {showLegend && (
            <Legend 
              wrapperStyle={{ 
                fontSize: '12px',
                color: 'var(--text-color)'
              }}
            />
          )}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}