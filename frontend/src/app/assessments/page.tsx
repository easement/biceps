'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Layout from '../../components/Layout';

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

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [filteredAssessments, setFilteredAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('');
  const [monthFilter, setMonthFilter] = useState<string>('');

  useEffect(() => {
    fetchAssessments();
  }, []);

  useEffect(() => {
    filterAssessments();
  }, [assessments, yearFilter, monthFilter]);

  const fetchAssessments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5001/api/assessments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (response.ok) {
        setAssessments(data.assessments);
      } else {
        setError(data.message || 'Failed to fetch assessments');
      }
    } catch (error) {
      console.error('Error fetching assessments:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filterAssessments = () => {
    let filtered = [...assessments];

    if (yearFilter) {
      filtered = filtered.filter(assessment => assessment.year.toString() === yearFilter);
    }

    if (monthFilter) {
      filtered = filtered.filter(assessment => assessment.month.toString() === monthFilter);
    }

    setFilteredAssessments(filtered);
  };

  const getMonthName = (month: number) => {
    return new Date(0, month - 1).toLocaleString('default', { month: 'long' });
  };

  const getRatingColor = (level: string) => {
    switch (level) {
      case 'LOW': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'HIGH': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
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

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading assessments...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Assessments</h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Track your BICEPS framework progress over time
            </p>
          </div>
          <Link
            href="/assessment/new"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            📝 New Assessment
          </Link>
        </div>

        {/* Filters */}
        {assessments.length > 0 && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <h3 className="text-md font-medium text-gray-900 dark:text-white mb-3">Filter Assessments</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Year
                </label>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">All Years</option>
                  {Array.from(new Set(assessments.map(a => a.year))).sort((a, b) => b - a).map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Month
                </label>
                <select
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {getMonthName(i + 1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setYearFilter('');
                    setMonthFilter('');
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
                >
                  Clear Filters
                </button>
              </div>
            </div>
            <div className="mt-3 text-sm text-gray-600 dark:text-gray-400">
              Showing {filteredAssessments.length} of {assessments.length} assessments
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
            <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Assessments List */}
        {filteredAssessments.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 text-gray-400">
              📊
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
              {assessments.length === 0 ? 'No assessments yet' : 'No assessments match your filters'}
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {assessments.length === 0 
                ? 'Get started by creating your first BICEPS assessment.'
                : 'Try adjusting your filters or create a new assessment.'
              }
            </p>
            <div className="mt-6">
              <Link
                href="/assessment/new"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                📝 Create Assessment
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredAssessments.map((assessment) => (
                <li key={assessment.id}>
                  <Link
                    href={`/assessments/${assessment.id}`}
                    className="block hover:bg-gray-50 dark:hover:bg-gray-700 px-4 py-4 sm:px-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="h-10 w-10 bg-indigo-100 dark:bg-indigo-900 rounded-lg flex items-center justify-center">
                            <span className="text-indigo-600 dark:text-indigo-400 text-lg">📊</span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="flex items-center">
                            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 truncate">
                              {getMonthName(assessment.month)} {assessment.year}
                            </p>
                            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                              {getAverageRating(assessment.ratings)}/3.0
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Created {new Date(assessment.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex space-x-1">
                          {assessment.ratings.slice(0, 3).map((rating, index) => (
                            <span
                              key={index}
                              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRatingColor(rating.currentRating)}`}
                            >
                              {rating.currentRating}
                            </span>
                          ))}
                          {assessment.ratings.length > 3 && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                              +{assessment.ratings.length - 3}
                            </span>
                          )}
                        </div>
                        <div className="text-gray-400">
                          →
                        </div>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Summary Stats */}
        {assessments.length > 0 && (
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
                    {filteredAssessments.length}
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
                    {filteredAssessments.length > 0 
                      ? (filteredAssessments.reduce((sum, assessment) => sum + parseFloat(getAverageRating(assessment.ratings)), 0) / filteredAssessments.length).toFixed(1)
                      : '0.0'
                    }/3.0
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-medium">📅</span>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Latest Assessment</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {filteredAssessments.length > 0 ? getMonthName(filteredAssessments[0].month) : 'None'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
