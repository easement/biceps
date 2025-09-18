'use client';

import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface BicepsPrinciple {
  principle: string;
  name: string;
  description: string;
  color: string;
  icon: string;
}

interface RatingScale {
  name: string;
  description: string;
  levels: Array<{
    level: string;
    name: string;
    description: string;
    color: string;
    score: number;
  }>;
}

export default function GuidancePage() {
  const [principles, setPrinciples] = useState<BicepsPrinciple[]>([]);
  const [ratingScales, setRatingScales] = useState<RatingScale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchGuidanceData();
  }, []);

  const fetchGuidanceData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [principlesResponse, ratingScalesResponse] = await Promise.all([
        fetch('http://localhost:5001/api/guidance/principles/overview', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:5001/api/guidance/rating-scales/info', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const principlesData = await principlesResponse.json();
      const ratingScalesData = await ratingScalesResponse.json();

      setPrinciples(principlesData.principles);
      setRatingScales([
        ratingScalesData.ratingScales.currentRating,
        ratingScalesData.ratingScales.importance,
        ratingScalesData.ratingScales.alignment
      ]);
    } catch (error) {
      console.error('Error fetching guidance data:', error);
      setError('Failed to load guidance information');
    } finally {
      setLoading(false);
    }
  };

  const getColorClasses = (color: string) => {
    const colorMap: { [key: string]: string } = {
      blue: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-200',
      green: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-200',
      yellow: 'bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-200',
      purple: 'bg-purple-50 border-purple-200 text-purple-800 dark:bg-purple-900/20 dark:border-purple-800 dark:text-purple-200',
      red: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-200',
      indigo: 'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-900/20 dark:border-indigo-800 dark:text-indigo-200',
    };
    return colorMap[color] || 'bg-gray-50 border-gray-200 text-gray-800 dark:bg-gray-900/20 dark:border-gray-800 dark:text-gray-200';
  };

  const getRatingColor = (level: string) => {
    switch (level) {
      case 'LOW': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'HIGH': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading guidance...</p>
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
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">BICEPS Framework Guidance</h1>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
            Learn about the BICEPS principles and how to assess yourself effectively
          </p>
        </div>

        {/* BICEPS Principles */}
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">The BICEPS Principles</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {principles.map((principle) => (
              <div
                key={principle.principle}
                className={`border-2 rounded-lg p-6 ${getColorClasses(principle.color)}`}
              >
                <div className="flex items-center mb-4">
                  <span className="text-3xl mr-3">{principle.icon}</span>
                  <h3 className="text-xl font-semibold">{principle.name}</h3>
                </div>
                <p className="text-sm leading-relaxed">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Rating Scales */}
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">Understanding the Rating Scales</h2>
          <div className="space-y-8">
            {ratingScales.map((scale) => (
              <div key={scale.name} className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {scale.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  {scale.description}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {scale.levels.map((level) => (
                    <div
                      key={level.level}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                    >
                      <div className="flex items-center mb-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRatingColor(level.level)}`}>
                          {level.name}
                        </span>
                        <span className="ml-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                          Score: {level.score}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {level.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assessment Tips */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">Assessment Tips</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Before You Start</h3>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li className="flex items-start">
                  <span className="text-green-500 mr-2">✓</span>
                  Take time to reflect on your current situation
                </li>
                <li className="flex items-start">
                  <span className="text-green-500 mr-2">✓</span>
                  Consider both personal and professional aspects
                </li>
                <li className="flex items-start">
                  <span className="text-green-500 mr-2">✓</span>
                  Be honest and objective in your self-assessment
                </li>
                <li className="flex items-start">
                  <span className="text-green-500 mr-2">✓</span>
                  Think about recent examples and experiences
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">During Assessment</h3>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">💡</span>
                  Rate your current performance realistically
                </li>
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">💡</span>
                  Consider the importance to your role and goals
                </li>
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">💡</span>
                  Evaluate how well your approach aligns with the principle
                </li>
                <li className="flex items-start">
                  <span className="text-blue-500 mr-2">💡</span>
                  Add specific improvement ideas and action steps
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
            Ready to Start Your Assessment?
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Now that you understand the BICEPS framework, create your first assessment to begin tracking your progress.
          </p>
          <a
            href="/assessment/new"
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            📝 Start New Assessment
          </a>
        </div>
      </div>
    </Layout>
  );
}
