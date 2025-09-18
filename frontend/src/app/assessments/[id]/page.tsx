'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Layout from '../../../components/Layout';
import BicepsRadarChart from '../../../components/BicepsRadarChart';

interface Assessment {
  id: string;
  month: number;
  year: number;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  ratings: Array<{
    id: string;
    principle: string;
    subCategory: string;
    currentRating: string;
    importance: string;
    alignment: string;
    improvementIdeas: string;
  }>;
}

interface BicepsPrinciple {
  principle: string;
  name: string;
  description: string;
  color: string;
  icon: string;
}

export default function AssessmentDetailPage() {
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [principles, setPrinciples] = useState<BicepsPrinciple[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const router = useRouter();
  const params = useParams();

  useEffect(() => {
    if (params.id) {
      fetchAssessmentData();
    }
  }, [params.id]);

  const fetchAssessmentData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [assessmentResponse, principlesResponse] = await Promise.all([
        fetch(`http://localhost:5001/api/assessments/${params.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:5001/api/guidance/principles/overview', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      const assessmentData = await assessmentResponse.json();
      const principlesData = await principlesResponse.json();

      if (assessmentResponse.ok) {
        setAssessment(assessmentData.assessment);
        setPrinciples(principlesData.principles);
      } else {
        setError(assessmentData.message || 'Failed to fetch assessment');
      }
    } catch (error) {
      console.error('Error fetching assessment:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5001/api/assessments/${params.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        router.push('/assessments');
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to delete assessment');
      }
    } catch (error) {
      console.error('Error deleting assessment:', error);
      setError('Network error. Please try again.');
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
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

  const getRatingIcon = (level: string) => {
    switch (level) {
      case 'LOW': return '🔴';
      case 'MEDIUM': return '🟡';
      case 'HIGH': return '🟢';
      default: return '⚪';
    }
  };

  const getOverallScore = () => {
    if (!assessment) return 0;
    const scores = assessment.ratings.map(rating => {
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
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading assessment...</p>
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

  if (!assessment) {
    return (
      <Layout>
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Assessment not found</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            The assessment you're looking for doesn't exist or you don't have permission to view it.
          </p>
          <div className="mt-6">
            <Link
              href="/assessments"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              ← Back to Assessments
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-3">
                <Link
                  href="/assessments"
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  ← Back
                </Link>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {getMonthName(assessment.month)} {assessment.year} Assessment
                </h1>
              </div>
              <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                <span>Created: {new Date(assessment.createdAt).toLocaleDateString()}</span>
                <span>Updated: {new Date(assessment.updatedAt).toLocaleDateString()}</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                  Overall Score: {getOverallScore()}/3.0
                </span>
              </div>
            </div>
            <div className="flex space-x-3">
              <Link
                href={`/assessments/${assessment.id}/edit`}
                className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                ✏️ Edit
              </Link>
              <button
                onClick={() => {
                  const data = {
                    assessment: `${getMonthName(assessment.month)} ${assessment.year} BICEPS Assessment`,
                    user: `${assessment.user.firstName} ${assessment.user.lastName}`,
                    date: new Date(assessment.createdAt).toLocaleDateString(),
                    ratings: assessment.ratings.map(rating => {
                      const principle = principles.find(p => p.principle === rating.principle);
                      return {
                        principle: principle?.name || rating.principle,
                        description: rating.description || 'No description',
                        currentRating: rating.currentRating,
                        importance: rating.importance,
                        alignment: rating.alignment,
                        improvementIdeas: rating.improvementIdeas || 'No improvement ideas'
                      };
                    })
                  };
                  
                  const jsonString = JSON.stringify(data, null, 2);
                  const blob = new Blob([jsonString], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `biceps-assessment-${assessment.year}-${assessment.month.toString().padStart(2, '0')}.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center px-4 py-2 border border-green-300 dark:border-green-600 text-sm font-medium rounded-md shadow-sm text-green-700 dark:text-green-300 bg-white dark:bg-gray-700 hover:bg-green-50 dark:hover:bg-green-900/20"
              >
                📥 Export
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center px-4 py-2 border border-red-300 dark:border-red-600 text-sm font-medium rounded-md shadow-sm text-red-700 dark:text-red-300 bg-white dark:bg-gray-700 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        </div>

        {/* BICEPS Ratings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assessment.ratings.map((rating) => {
            const principle = principles.find(p => p.principle === rating.principle);
            return (
              <div key={`${rating.principle}-${rating.subCategory}`} className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <div className="flex items-center mb-4">
                  <span className="text-2xl mr-3">{principle?.icon}</span>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {principle?.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {principle?.description}
                    </p>
                  </div>
                </div>

                {rating.description && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 p-3 rounded-md">
                      {rating.description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Current Rating</p>
                    <div className="flex flex-col items-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRatingColor(rating.currentRating)}`}>
                        {getRatingIcon(rating.currentRating)} {rating.currentRating}
                      </span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Importance</p>
                    <div className="flex flex-col items-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRatingColor(rating.importance)}`}>
                        {getRatingIcon(rating.importance)} {rating.importance}
                      </span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Alignment</p>
                    <div className="flex flex-col items-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRatingColor(rating.alignment)}`}>
                        {getRatingIcon(rating.alignment)} {rating.alignment}
                      </span>
                    </div>
                  </div>
                </div>

                {rating.improvementIdeas && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Improvement Ideas</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md">
                      {rating.improvementIdeas}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Visualization and Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Radar Chart */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">BICEPS Radar Chart</h2>
            <BicepsRadarChart 
              ratings={assessment.ratings}
              title=""
              showLegend={true}
            />
          </div>

          {/* Assessment Summary */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Assessment Summary</h2>
            
            <div className="grid grid-cols-1 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                  {getOverallScore()}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Overall Score</p>
                <p className="text-xs text-gray-500 dark:text-gray-500">out of 3.0</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {assessment.ratings.filter(r => r.currentRating === 'HIGH').length}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">High Ratings</p>
                  <p className="text-xs text-gray-500 dark:text-gray-500">strong areas</p>
                </div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                    {assessment.ratings.filter(r => r.currentRating === 'LOW' || r.currentRating === 'MEDIUM').length}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Growth Areas</p>
                  <p className="text-xs text-gray-500 dark:text-gray-500">opportunities</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Insights */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Key Insights</h2>
          <div className="space-y-3">
            {assessment.ratings
              .filter(rating => rating.improvementIdeas)
              .map(rating => {
                const principle = principles.find(p => p.principle === rating.principle);
                return (
                  <div key={`insight-${rating.principle}-${rating.subCategory}`} className="flex items-start space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <span className="text-lg">{principle?.icon}</span>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {principle?.name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {rating.improvementIdeas}
                      </p>
                    </div>
                  </div>
                );
              })}
            {assessment.ratings.filter(rating => rating.improvementIdeas).length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic text-center py-4">
                No improvement ideas recorded for this assessment.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900">
                <span className="text-red-600 dark:text-red-400 text-xl">⚠️</span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mt-4">Delete Assessment</h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Are you sure you want to delete this assessment? This action cannot be undone.
                </p>
              </div>
              <div className="items-center px-4 py-3">
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="px-4 py-2 bg-gray-500 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleteLoading}
                    className="px-4 py-2 bg-red-600 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:opacity-50"
                  >
                    {deleteLoading ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
