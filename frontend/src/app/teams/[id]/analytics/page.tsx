'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Layout from '../../../../components/Layout';
import BicepsRadarChart from '../../../../components/BicepsRadarChart';
import TeamComparisonChart from '../../../../components/TeamComparisonChart';
import { apiUrl } from '../../../../config/api';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

interface TeamAnalytics {
  team: {
    id: string;
    name: string;
    description: string;
    memberCount: number;
    members: User[];
  };
  analytics: {
    aggregatedRatings: Array<{
      principle: string;
      subCategory: string;
      averageCurrentRating: number;
      averageImportance: number;
      averageAlignment: number;
      responseCount: number;
    }>;
    memberComparisons: Array<{
      user: User;
      assessmentDate: string;
      month: number;
      year: number;
      ratings: Array<{
        principle: string;
        subCategory: string;
        currentRating: string;
        importance: string;
        alignment: string;
      }>;
    }>;
    teamAverages: Record<string, {
      averageCurrentRating: number;
      averageImportance: number;
      averageAlignment: number;
    }>;
    recentActivity: Array<{
      id: string;
      user: User;
      month: number;
      year: number;
      createdAt: string;
    }>;
  };
}

interface BicepsPrinciple {
  principle: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  subCategories: Array<{
    key: string;
    name: string;
    description: string;
  }>;
}

export default function TeamAnalyticsPage() {
  const [analytics, setAnalytics] = useState<TeamAnalytics | null>(null);
  const [principles, setPrinciples] = useState<BicepsPrinciple[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedView, setSelectedView] = useState<'overview' | 'comparisons' | 'activity'>('overview');
  const router = useRouter();
  const params = useParams();
  const teamId = params.id as string;

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        const [analyticsRes, principlesRes] = await Promise.all([
          fetch(apiUrl(`/api/teams/${teamId}/analytics`), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(apiUrl('/api/guidance/principles/overview'), {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);

        if (!analyticsRes.ok) {
          if (analyticsRes.status === 403) {
            throw new Error('You do not have permission to view team analytics');
          }
          throw new Error('Failed to fetch team analytics');
        }

        const analyticsData = await analyticsRes.json();
        const principlesData = await principlesRes.json();

        setAnalytics(analyticsData);
        setPrinciples(principlesData.principles);
      } catch (error) {
        console.error('Error fetching team analytics:', error);
        setError(error instanceof Error ? error.message : 'Failed to load team analytics');
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, [teamId, router]);

  const getRatingColor = (rating: number) => {
    if (rating >= 2.5) return 'text-green-600';
    if (rating >= 1.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRatingLabel = (rating: number) => {
    if (rating >= 2.5) return 'High';
    if (rating >= 1.5) return 'Medium';
    return 'Low';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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

  if (!analytics) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <p className="text-gray-500">No analytics data available</p>
        </div>
      </Layout>
    );
  }

  // Convert aggregated ratings to radar chart format
  const radarData = Object.entries(analytics.analytics.teamAverages).map(([principle, averages]) => ({
    principle: principle.charAt(0) + principle.slice(1).toLowerCase().replace('_', '/'),
    current: averages.averageCurrentRating,
    importance: averages.averageImportance,
    alignment: averages.averageAlignment
  }));

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {analytics.team.name} Analytics
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {analytics.team.description}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                {analytics.team.memberCount} team members
              </p>
            </div>
            <button
              onClick={() => router.push('/teams')}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-600"
            >
              Back to Teams
            </button>
          </div>
        </div>

        {/* View Selector */}
        <div className="mb-6">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              {[
                { key: 'overview', label: 'Overview', icon: '📊' },
                { key: 'comparisons', label: 'Member Comparisons', icon: '👥' },
                { key: 'activity', label: 'Recent Activity', icon: '📈' }
              ].map((view) => (
                <button
                  key={view.key}
                  onClick={() => setSelectedView(view.key as any)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    selectedView === view.key
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <span className="mr-2">{view.icon}</span>
                  {view.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Overview Tab */}
        {selectedView === 'overview' && (
          <div className="space-y-8">
            {/* Team Radar Chart */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Team BICEPS Overview
              </h2>
              <div className="h-96">
                <BicepsRadarChart 
                  ratings={radarData.map(item => ({
                    principle: item.principle,
                    subCategory: '', // Not used in aggregated view
                    currentRating: item.current >= 2.5 ? 'HIGH' : item.current >= 1.5 ? 'MEDIUM' : 'LOW',
                    importance: item.importance >= 2.5 ? 'HIGH' : item.importance >= 1.5 ? 'MEDIUM' : 'LOW',
                    alignment: item.alignment >= 2.5 ? 'HIGH' : item.alignment >= 1.5 ? 'MEDIUM' : 'LOW'
                  }))}
                  title="Team Average Ratings"
                />
              </div>
            </div>

            {/* Team Averages Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Object.entries(analytics.analytics.teamAverages).map(([principle, averages]) => {
                const principleInfo = principles.find(p => p.principle === principle);
                return (
                  <div key={principle} className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                    <div className="flex items-center mb-4">
                      <span className="text-2xl mr-3">{principleInfo?.icon || '📊'}</span>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {principleInfo?.name || principle}
                      </h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Current:</span>
                        <span className={`text-sm font-medium ${getRatingColor(averages.averageCurrentRating)}`}>
                          {averages.averageCurrentRating.toFixed(1)} ({getRatingLabel(averages.averageCurrentRating)})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Importance:</span>
                        <span className={`text-sm font-medium ${getRatingColor(averages.averageImportance)}`}>
                          {averages.averageImportance.toFixed(1)} ({getRatingLabel(averages.averageImportance)})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Alignment:</span>
                        <span className={`text-sm font-medium ${getRatingColor(averages.averageAlignment)}`}>
                          {averages.averageAlignment.toFixed(1)} ({getRatingLabel(averages.averageAlignment)})
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Member Comparisons Tab */}
        {selectedView === 'comparisons' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Team Member Comparisons
              </h2>
              {analytics.analytics.memberComparisons.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-2">📊</div>
                  <p className="text-gray-500 dark:text-gray-400">No assessments available for comparison</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500">Team members need to complete assessments to see comparisons</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {analytics.analytics.memberComparisons.map((member) => (
                    <div key={member.user.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {member.user.firstName} {member.user.lastName}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Last assessment: {member.month}/{member.year}
                          </p>
                        </div>
                      </div>
                      <div className="h-64">
                        <BicepsRadarChart 
                          ratings={member.ratings}
                          title={`${member.user.firstName}'s BICEPS`}
                          showLegend={false}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recent Activity Tab */}
        {selectedView === 'activity' && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Recent Team Activity
            </h2>
            {analytics.analytics.recentActivity.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">📈</div>
                <p className="text-gray-500 dark:text-gray-400">No recent activity</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">Team members' assessments from the last 3 months will appear here</p>
              </div>
            ) : (
              <div className="space-y-4">
                {analytics.analytics.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 dark:text-blue-400 font-medium">
                          {activity.user.firstName.charAt(0)}{activity.user.lastName.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {activity.user.firstName} {activity.user.lastName}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Completed BICEPS assessment for {activity.month}/{activity.year}
                        </p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(activity.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
