'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Assessment {
  id: string;
  month: number;
  year: number;
  ratings: Array<{
    principle: string;
    subCategory: string;
    currentRating: string;
    importance: string;
    alignment: string; // Calculated by backend
  }>;
}

interface BicepsTrendChartProps {
  assessments: Assessment[];
  selectedPrinciple?: string;
  title?: string;
}

export default function BicepsTrendChart({ 
  assessments, 
  selectedPrinciple = 'BELONGING', 
  title = 'BICEPS Trend Over Time' 
}: BicepsTrendChartProps) {
  const getRatingValue = (rating: string) => {
    switch (rating) {
      case 'LOW': return 1;
      case 'MEDIUM': return 2;
      case 'HIGH': return 3;
      default: return 0;
    }
  };

  const getMonthName = (month: number) => {
    return new Date(0, month - 1).toLocaleString('default', { month: 'short' });
  };

  const calculatePrincipleAverage = (ratings: Array<{ principle: string; subCategory: string; currentRating: string; importance: string; alignment: string; }>, principle: string, metric: 'currentRating' | 'importance' | 'alignment') => {
    const principleRatings = ratings.filter(r => r.principle === principle);
    if (principleRatings.length === 0) return 0;
    
    const sum = principleRatings.reduce((acc, rating) => acc + getRatingValue(rating[metric]), 0);
    return Math.round((sum / principleRatings.length) * 10) / 10;
  };

  // Sort assessments by date and create chart data
  const sortedAssessments = [...assessments].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });

  const chartData = sortedAssessments.map(assessment => {
    return {
      period: `${getMonthName(assessment.month)} ${assessment.year}`,
      month: assessment.month,
      year: assessment.year,
      current: calculatePrincipleAverage(assessment.ratings, selectedPrinciple, 'currentRating'),
      importance: calculatePrincipleAverage(assessment.ratings, selectedPrinciple, 'importance'),
      alignment: calculatePrincipleAverage(assessment.ratings, selectedPrinciple, 'alignment'),
    };
  });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 dark:text-white">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value}/3 ({
                entry.value <= 1.3 ? 'Low' : 
                entry.value <= 2.3 ? 'Medium' : 
                'High'
              })
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (assessments.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-400 text-4xl mb-2">📈</div>
          <p className="text-gray-500 dark:text-gray-400">No assessment data available</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">Complete multiple assessments to see trends</p>
        </div>
      </div>
    );
  }

  if (assessments.length === 1) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-400 text-4xl mb-2">📊</div>
          <p className="text-gray-500 dark:text-gray-400">Single assessment available</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">Complete more assessments to see trends over time</p>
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
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
          <XAxis 
            dataKey="period" 
            className="text-xs fill-gray-600 dark:fill-gray-400"
            angle={-45}
            textAnchor="end"
            height={60}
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
          <Line
            type="monotone"
            dataKey="current"
            stroke="#3B82F6"
            strokeWidth={3}
            dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
            name="Current Rating"
          />
          <Line
            type="monotone"
            dataKey="importance"
            stroke="#10B981"
            strokeWidth={2}
            dot={{ fill: '#10B981', strokeWidth: 2, r: 3 }}
            name="Importance"
          />
          <Line
            type="monotone"
            dataKey="alignment"
            stroke="#F59E0B"
            strokeWidth={2}
            dot={{ fill: '#F59E0B', strokeWidth: 2, r: 3 }}
            name="Alignment"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}