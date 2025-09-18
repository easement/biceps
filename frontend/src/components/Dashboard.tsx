'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import BicepsRadarChart from './BicepsRadarChart';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface BicepsSubCategory {
  key: string;
  name: string;
  description: string;
}

interface BicepsPrinciple {
  principle: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  subCategories: BicepsSubCategory[];
}

interface Assessment {
  id: string;
  month: number;
  year: number;
  createdAt: string;
  ratings: Array<{
    principle: string;
    subCategory: string;
    currentRating: string;
    importance: string;
    alignment: string;
  }>;
}

interface AssessmentStats {
  totalAssessments: number;
  latestAssessment: Assessment | null;
  monthlyStats: Array<{
    year: number;
    month: number;
    _count: { id: number };
  }>;
}

interface BicepsPrinciple {
  principle: string;
  name: string;
  description: string;
  color: string;
  icon: string;
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<AssessmentStats | null>(null);
  const [principles, setPrinciples] = useState<BicepsPrinciple[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      if (userData) {
        setUser(JSON.parse(userData));
      }

      const [statsResponse, principlesResponse] = await Promise.all([
        fetch('http://localhost:5001/api/assessments/stats/summary', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:5001/api/guidance/principles/overview', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const statsData = await statsResponse.json();
      const principlesData = await principlesResponse.json();

      setStats(statsData);
      setPrinciples(principlesData.principles);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getRatingColor = (level: string) => {
    switch (level) {
      case 'LOW': return 'text-red-600 dark:text-red-400';
      case 'MEDIUM': return 'text-yellow-600 dark:text-yellow-400';
      case 'HIGH': return 'text-green-600 dark:text-green-400';
      default: return 'text-gray-600 dark:text-gray-400';
    }
  };

  const getRatingIcon = (level: string) => {
    switch (level) {
      case 'LOW': return '🔴';
      case 'MEDIUM': return '🟡';
      case 'HIGH': return '🟢';
      default: return '⚪';
    }
  };

  const getMonthName = (month: number) => {
    return new Date(0, month - 1).toLocaleString('default', { month: 'long' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
        <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Welcome back, {user?.firstName}!
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Track your BICEPS framework progress and continue your development journey.
            </p>
          </div>
          <div className="flex space-x-3">
            <Link
              href="/assessment/new"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              📝 New Assessment
            </Link>
            <Link
              href="/assessments"
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              📋 View All
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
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
                {stats?.totalAssessments || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">📅</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Latest Assessment</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                {stats?.latestAssessment 
                  ? `${getMonthName(stats.latestAssessment.month)} ${stats.latestAssessment.year}`
                  : 'None'
                }
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                <span className="text-white text-sm font-medium">🎯</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">BICEPS Principles</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">6</p>
            </div>
          </div>
        </div>
      </div>

      {/* Latest Assessment Details */}
      {stats?.latestAssessment && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Radar Chart */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Latest Assessment - {getMonthName(stats.latestAssessment.month)} {stats.latestAssessment.year}
              </h2>
              <Link
                href={`/assessments/${stats.latestAssessment.id}`}
                className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500"
              >
                View Details →
              </Link>
            </div>
            <BicepsRadarChart 
              ratings={stats.latestAssessment.ratings}
              title=""
              showLegend={true}
            />
          </div>

          {/* Assessment Breakdown */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Rating Breakdown</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stats.latestAssessment.ratings.map((rating) => {
                const principle = principles.find(p => p.principle === rating.principle);
                const subCategory = principle?.subCategories?.find(sc => sc.key === rating.subCategory);
                return (
                  <div key={`${rating.principle}-${rating.subCategory}`} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <span className="text-lg mr-2">{principle?.icon}</span>
                      <div>
                        <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                          {subCategory?.name || rating.subCategory}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {principle?.name}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400">Current:</span>
                        <span className={`font-medium ${getRatingColor(rating.currentRating)}`}>
                          {getRatingIcon(rating.currentRating)} {rating.currentRating}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400">Importance:</span>
                        <span className={`font-medium ${getRatingColor(rating.importance)}`}>
                          {getRatingIcon(rating.importance)} {rating.importance}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400">Alignment:</span>
                        <span className={`font-medium ${getRatingColor(rating.alignment)}`}>
                          {getRatingIcon(rating.alignment)} {rating.alignment}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/assessment/new"
            className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900 rounded-lg flex items-center justify-center">
                <span className="text-indigo-600 dark:text-indigo-400 text-lg">📝</span>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">New Assessment</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Start a new BICEPS assessment</p>
            </div>
          </Link>

          <Link
            href="/assessments"
            className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <span className="text-green-600 dark:text-green-400 text-lg">📋</span>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">View Assessments</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Review your assessment history</p>
            </div>
          </Link>

          <Link
            href="/teams"
            className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <span className="text-blue-600 dark:text-blue-400 text-lg">👥</span>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">Teams</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Manage your teams</p>
            </div>
          </Link>

          <Link
            href="/guidance"
            className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                <span className="text-purple-600 dark:text-purple-400 text-lg">💡</span>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">Guidance</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Learn about BICEPS principles</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      {stats?.monthlyStats && stats.monthlyStats.length > 0 && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Activity</h2>
          <div className="space-y-2">
            {stats.monthlyStats.slice(0, 5).map((stat, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700 last:border-b-0">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                    <span className="text-gray-600 dark:text-gray-400 text-sm">📊</span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Assessment completed
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {getMonthName(stat.month)} {stat.year}
                    </p>
                  </div>
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {stat._count.id} assessment{stat._count.id !== 1 ? 's' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
