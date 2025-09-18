'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Layout from '../../../../components/Layout';
import BicepsTrendChart from '../../../../components/BicepsTrendChart';
import { apiUrl } from '../../../../config/api';

interface TeamTrends {
  team: {
    id: string;
    name: string;
    memberCount: number;
  };
  dateRange: {
    startDate: string;
    endDate: string;
    monthsBack: number;
  };
  trends: Array<{
    year: number;
    month: number;
    period: string;
    assessmentCount: number;
    principleAverages: Record<string, {
      averageCurrentRating: number;
      averageImportance: number;
      averageAlignment: number;
      responseCount: number;
    }>;
  }>;
}

interface BicepsPrinciple {
  principle: string;
  name: string;
  description: string;
  color: string;
  icon: string;
}

export default function TeamTrendsPage() {
  const [trends, setTrends] = useState<TeamTrends | null>(null);
  const [principles, setPrinciples] = useState<BicepsPrinciple[]>([]);
  const [selectedPrinciple, setSelectedPrinciple] = useState<string>('BELONGING');
  const [monthsBack, setMonthsBack] = useState<number>(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const params = useParams();
  const teamId = params.id as string;

  useEffect(() => {
    async function fetchTrends() {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        setLoading(true);
        const [trendsRes, principlesRes] = await Promise.all([
          fetch(apiUrl(`/api/teams/${teamId}/trends?months=${monthsBack}`), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(apiUrl('/api/guidance/principles/overview'), {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);

        if (!trendsRes.ok) {
          if (trendsRes.status === 403) {
            throw new Error('You do not have permission to view team trends');
          }
          throw new Error('Failed to fetch team trends');
        }

        const trendsData = await trendsRes.json();
        const principlesData = await principlesRes.json();

        setTrends(trendsData);
        setPrinciples(principlesData.principles);
      } catch (error) {
        console.error('Error fetching team trends:', error);
        setError(error instanceof Error ? error.message : 'Failed to load team trends');
      } finally {
        setLoading(false);
      }
    }

    fetchTrends();
  }, [teamId, monthsBack, router]);

  const handleMonthsChange = (newMonths: number) => {
    setMonthsBack(newMonths);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-red-500 text-center p-4 border border-red-300 rounded-md">
            <p className="font-bold">Error:</p>
            <p>{error}</p>
            <button 
              onClick={() => router.push('/teams')}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
            >
              Back to Teams
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  if (!trends) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <p className="text-gray-500">No trends data available</p>
        </div>
      </Layout>
    );
  }

  // Convert trends data to format expected by BicepsTrendChart
  const chartData = trends.trends.map(trend => ({
    id: `${trend.year}-${trend.month}`,
    month: trend.month,
    year: trend.year,
    ratings: Object.entries(trend.principleAverages).flatMap(([principle, averages]) => 
      // Create a mock rating for each principle (we don't have sub-categories in trends)
      [{
        principle,
        subCategory: 'AVERAGE', // Placeholder since trends are aggregated
        currentRating: averages.averageCurrentRating >= 2.5 ? 'HIGH' : averages.averageCurrentRating >= 1.5 ? 'MEDIUM' : 'LOW',
        importance: averages.averageImportance >= 2.5 ? 'HIGH' : averages.averageImportance >= 1.5 ? 'MEDIUM' : 'LOW',
        alignment: averages.averageAlignment >= 2.5 ? 'HIGH' : averages.averageAlignment >= 1.5 ? 'MEDIUM' : 'LOW'
      }]
    )
  }));

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {trends.team.name} Trends
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Team BICEPS trends over time ({trends.team.memberCount} members)
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                {new Date(trends.dateRange.startDate).toLocaleDateString()} - {new Date(trends.dateRange.endDate).toLocaleDateString()}
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => router.push(`/teams/${teamId}/analytics`)}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-600"
              >
                📊 Analytics
              </button>
              <button
                onClick={() => router.push('/teams')}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-600"
              >
                Back to Teams
              </button>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="mb-6 bg-white dark:bg-gray-800 shadow rounded-lg p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Time Period
              </label>
              <select
                value={monthsBack}
                onChange={(e) => handleMonthsChange(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value={6}>Last 6 months</option>
                <option value={12}>Last 12 months</option>
                <option value={18}>Last 18 months</option>
                <option value={24}>Last 24 months</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                BICEPS Principle
              </label>
              <select
                value={selectedPrinciple}
                onChange={(e) => setSelectedPrinciple(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                {principles.map((principle) => (
                  <option key={principle.principle} value={principle.principle}>
                    {principle.icon} {principle.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Trends Chart */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Team Trends Over Time
          </h2>
          {chartData.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 text-4xl mb-2">📈</div>
              <p className="text-gray-500 dark:text-gray-400">No trend data available</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">Team members need to complete multiple assessments over time to see trends</p>
            </div>
          ) : (
            <div className="h-96">
              <BicepsTrendChart
                assessments={chartData}
                selectedPrinciple={selectedPrinciple}
                title={`${principles.find(p => p.principle === selectedPrinciple)?.name || selectedPrinciple} Trends`}
              />
            </div>
          )}
        </div>

        {/* Monthly Breakdown */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Monthly Breakdown
          </h2>
          {trends.trends.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-400 text-4xl mb-2">📊</div>
              <p className="text-gray-500 dark:text-gray-400">No monthly data available</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Period
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Assessments
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Avg Current
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Avg Importance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Avg Alignment
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {trends.trends.map((trend) => {
                    const principleData = trend.principleAverages[selectedPrinciple];
                    return (
                      <tr key={trend.period}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          {trend.month}/{trend.year}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {trend.assessmentCount}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {principleData ? principleData.averageCurrentRating.toFixed(1) : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {principleData ? principleData.averageImportance.toFixed(1) : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {principleData ? principleData.averageAlignment.toFixed(1) : 'N/A'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
