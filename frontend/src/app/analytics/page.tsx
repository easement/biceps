'use client';

import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import BicepsRadarChart from '../../components/BicepsRadarChart';
import BicepsTrendChart from '../../components/BicepsTrendChart';

interface Assessment {
  id: string;
  month: number;
  year: number;
  createdAt: string;
  ratings: Array<{
    principle: string;
    currentRating: string;
    importance: string;
    alignment: string;
  }>;
}

interface BicepsPrinciple {
  principle: string;
  name: string;
  description: string;
  color: string;
  icon: string;
}

export default function AnalyticsPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [principles, setPrinciples] = useState<BicepsPrinciple[]>([]);
  const [selectedPrinciple, setSelectedPrinciple] = useState('BALANCE');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [assessmentsResponse, principlesResponse] = await Promise.all([
        fetch('http://localhost:5001/api/assessments', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:5001/api/guidance/principles/overview', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const assessmentsData = await assessmentsResponse.json();
      const principlesData = await principlesResponse.json();

      if (assessmentsResponse.ok) {
        setAssessments(assessmentsData.assessments);
        setPrinciples(principlesData.principles);
      } else {
        setError(assessmentsData.message || 'Failed to fetch analytics data');
      }
    } catch (error) {
      console.error('Error fetching analytics data:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getMonthName = (month: number) => {
    return new Date(0, month - 1).toLocaleString('default', { month: 'long' });
  };

  const getAverageRating = (ratings: Assessment['ratings']) => {
    const scores = ratings.map(rating => {
      const currentScore = rating.currentRating === 'LOW' ? 1 : rating.currentRating === 'MEDIUM' ? 2 : 3;
      const importanceScore = rating.importance === 'LOW' ? 1 : rating.importance === 'MEDIUM' ? 2 : 3;
      const alignmentScore = rating.alignment === 'LOW' ? 1 : rating.alignment === 'MEDIUM' ? 2 : 3;
      return (currentScore + importanceScore + alignmentScore) / 3;
    });
    return (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
  };

  const getProgressTrend = () => {
    if (assessments.length < 2) return null;
    
    const sortedAssessments = [...assessments].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });

    const firstScore = parseFloat(getAverageRating(sortedAssessments[0].ratings));
    const lastScore = parseFloat(getAverageRating(sortedAssessments[sortedAssessments.length - 1].ratings));
    const change = lastScore - firstScore;

    return {
      change: change.toFixed(1),
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
      percentage: ((Math.abs(change) / firstScore) * 100).toFixed(1)
    };
  };

  const trend = getProgressTrend();

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading analytics...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
          <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics & Insights</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Visualize your BICEPS framework progress and identify trends
          </p>
        </div>

        {assessments.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 text-gray-400">
              📊
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No assessment data</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Complete your first assessment to start viewing analytics.
            </p>
          </div>
        ) : (
          <>
            {/* Overall Progress */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-indigo-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-medium">📊</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Assessments</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                      {assessments.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-medium">📈</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Average Score</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                      {(assessments.reduce((sum, assessment) => sum + parseFloat(getAverageRating(assessment.ratings)), 0) / assessments.length).toFixed(1)}/3.0
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
                      trend?.direction === 'up' ? 'bg-green-500' : 
                      trend?.direction === 'down' ? 'bg-red-500' : 'bg-gray-500'
                    }`}>
                      <span className="text-white text-sm font-medium">
                        {trend?.direction === 'up' ? '📈' : trend?.direction === 'down' ? '📉' : '📊'}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Progress Trend</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                      {trend ? `${trend.direction === 'up' ? '+' : trend.direction === 'down' ? '-' : ''}${Math.abs(parseFloat(trend.change))}` : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Latest Assessment Radar Chart */}
            {assessments.length > 0 && (
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Latest Assessment - {getMonthName(assessments[0].month)} {assessments[0].year}
                </h2>
                <BicepsRadarChart 
                  ratings={assessments[0].ratings}
                  title=""
                  showLegend={true}
                />
              </div>
            )}

            {/* Trend Analysis */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Trend Analysis</h2>
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Principle:
                  </label>
                  <select
                    value={selectedPrinciple}
                    onChange={(e) => setSelectedPrinciple(e.target.value)}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white text-sm"
                  >
                    {principles.map(principle => (
                      <option key={principle.principle} value={principle.principle}>
                        {principle.icon} {principle.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <BicepsTrendChart 
                assessments={assessments}
                selectedPrinciple={selectedPrinciple}
                title=""
              />
            </div>

            {/* Principle Breakdown */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Principle Performance Overview</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {principles.map(principle => {
                  const latestRating = assessments[0]?.ratings.find(r => r.principle === principle.principle);
                  const avgCurrentRating = assessments.reduce((sum, assessment) => {
                    const rating = assessment.ratings.find(r => r.principle === principle.principle);
                    return sum + (rating ? (rating.currentRating === 'LOW' ? 1 : rating.currentRating === 'MEDIUM' ? 2 : 3) : 0);
                  }, 0) / assessments.length;

                  return (
                    <div key={principle.principle} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <span className="text-xl mr-2">{principle.icon}</span>
                        <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                          {principle.name}
                        </h3>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500 dark:text-gray-400">Latest:</span>
                          <span className={`font-medium ${
                            latestRating?.currentRating === 'HIGH' ? 'text-green-600 dark:text-green-400' :
                            latestRating?.currentRating === 'MEDIUM' ? 'text-yellow-600 dark:text-yellow-400' :
                            'text-red-600 dark:text-red-400'
                          }`}>
                            {latestRating?.currentRating || 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500 dark:text-gray-400">Average:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {avgCurrentRating.toFixed(1)}/3.0
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Assessment History */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Assessment History</h2>
              <div className="space-y-3">
                {assessments.slice(0, 5).map((assessment, index) => (
                  <div key={assessment.id} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center">
                        <span className="text-indigo-600 dark:text-indigo-400 text-sm font-medium">
                          {index + 1}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {getMonthName(assessment.month)} {assessment.year}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(assessment.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {getAverageRating(assessment.ratings)}/3.0
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">avg score</p>
                      </div>
                      <Link
                        href={`/assessments/${assessment.id}`}
                        className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 text-sm"
                      >
                        View →
                      </Link>
                    </div>
                  </div>
                ))}
                {assessments.length > 5 && (
                  <div className="text-center pt-3">
                    <Link
                      href="/assessments"
                      className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 text-sm font-medium"
                    >
                      View all {assessments.length} assessments →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
