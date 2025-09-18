'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Layout from '../../../../components/Layout';
import BicepsAssessmentForm from '../../../../components/BicepsAssessmentForm';

interface Assessment {
  id: string;
  month: number;
  year: number;
  teamId: string | null;
  ratings: Array<{
    principle: string;
    description: string;
    currentRating: string;
    importance: string;
    alignment: string;
    improvementIdeas: string;
  }>;
}

export default function EditAssessmentPage() {
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();
  const params = useParams();

  useEffect(() => {
    if (params.id) {
      fetchAssessment();
    }
  }, [params.id]);

  const fetchAssessment = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5001/api/assessments/${params.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (response.ok) {
        setAssessment(data.assessment);
      } else {
        setError(data.message || 'Failed to fetch assessment');
      }
    } catch (error) {
      console.error('Error fetching assessment:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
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
            The assessment you're trying to edit doesn't exist or you don't have permission to edit it.
          </p>
        </div>
      </Layout>
    );
  }

  const formData = {
    id: assessment.id,
    month: assessment.month,
    year: assessment.year,
    teamId: assessment.teamId,
    ratings: assessment.ratings
  };

  return (
    <Layout>
      <BicepsAssessmentForm initialData={formData} isEditing={true} />
    </Layout>
  );
}
