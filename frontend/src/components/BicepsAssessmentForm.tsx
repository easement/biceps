'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import HelpTooltip from './HelpTooltip';
import { apiUrl } from '../config/api';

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

interface AssessmentData {
  id?: string;
  month: number;
  year: number;
  teamId?: string;
  ratings: Array<{
    principle: string;
    subCategory: string;
    currentRating: string;
    importance: string;
    improvementIdeas: string;
  }>;
}

interface BicepsAssessmentFormProps {
  initialData?: AssessmentData;
  isEditing?: boolean;
}

export default function BicepsAssessmentForm({ initialData, isEditing = false }: BicepsAssessmentFormProps) {
  const [principles, setPrinciples] = useState<BicepsPrinciple[]>([]);
  const [ratingScales, setRatingScales] = useState<RatingScale[]>([]);
  const [formData, setFormData] = useState<AssessmentData>({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    ratings: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    }
  }, [initialData]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const [principlesRes, ratingScalesRes] = await Promise.all([
        fetch(apiUrl('/api/guidance/principles/overview'), {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(apiUrl('/api/guidance/rating-scales/info'), {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (!principlesRes.ok || !ratingScalesRes.ok) {
        throw new Error('Failed to fetch data');
      }

      const principlesData = await principlesRes.json();
      const ratingScalesData = await ratingScalesRes.json();

      setPrinciples(principlesData.principles);
      setRatingScales(ratingScalesData.ratingScales);

      // Initialize ratings for all sub-categories if not editing
      if (!isEditing && !initialData) {
        const initialRatings = principlesData.principles.flatMap((principle: BicepsPrinciple) =>
          principle.subCategories.map((subCategory: BicepsSubCategory) => ({
            principle: principle.principle,
            subCategory: subCategory.key,
            currentRating: 'MEDIUM',
            importance: 'MEDIUM',
            improvementIdeas: ''
          }))
        );
        setFormData(prev => ({ ...prev, ratings: initialRatings }));
      }

      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load assessment data');
      setIsLoading(false);
    }
  };

  const handleRatingChange = (principleKey: string, subCategoryKey: string, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      ratings: prev.ratings.map(rating => 
        rating.principle === principleKey && rating.subCategory === subCategoryKey
          ? { ...rating, [field]: value }
          : rating
      )
    }));
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    // Check if all sub-categories have ratings
    const expectedRatings = principles.reduce((total, principle) => total + principle.subCategories.length, 0);
    if (formData.ratings.length !== expectedRatings) {
      errors.push(`Missing ratings for some sub-categories. Expected ${expectedRatings}, got ${formData.ratings.length}.`);
    }

    // Check if all ratings have required fields
    formData.ratings.forEach((rating, index) => {
      if (!rating.currentRating || !rating.importance) {
        errors.push(`Rating ${index + 1} is missing required fields.`);
      }
    });

    // Check if month and year are valid
    if (!formData.month || formData.month < 1 || formData.month > 12) {
      errors.push('Please select a valid month.');
    }

    if (!formData.year || formData.year < 2020 || formData.year > new Date().getFullYear() + 1) {
      errors.push('Please select a valid year.');
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const url = isEditing ? apiUrl(`/api/assessments/${initialData?.id}`) : apiUrl('/api/assessments');
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        
        // Handle the case where assessment already exists
        if (response.status === 409 && errorData.existingAssessmentId) {
          const shouldEdit = window.confirm(
            `${errorData.message}\n\nWould you like to edit your existing assessment instead?`
          );
          
          if (shouldEdit) {
            router.push(`/assessments/${errorData.existingAssessmentId}/edit`);
            return;
          }
        }
        
        throw new Error(errorData.message || 'Failed to save assessment');
      }

      router.push('/dashboard');
    } catch (error) {
      console.error('Error saving assessment:', error);
      setError(error instanceof Error ? error.message : 'Failed to save assessment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRatingColor = (level: string) => {
    switch (level) {
      case 'HIGH': return 'text-green-600';
      case 'MEDIUM': return 'text-yellow-600';
      case 'LOW': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getPrincipleColor = (color: string) => {
    const colorMap: { [key: string]: string } = {
      blue: 'border-blue-500 bg-blue-50',
      green: 'border-green-500 bg-green-50',
      yellow: 'border-yellow-500 bg-yellow-50',
      purple: 'border-purple-500 bg-purple-50',
      red: 'border-red-500 bg-red-50',
      indigo: 'border-indigo-500 bg-indigo-50'
    };
    return colorMap[color] || 'border-gray-500 bg-gray-50';
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {isEditing ? 'Edit' : 'Create New'} BICEPS Assessment
        </h1>
        <p className="text-gray-600">
          Rate each aspect of your work experience based on Paloma Medina's BICEPS framework.
          Each principle has multiple sub-categories to provide a comprehensive view.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      {validationErrors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Please fix the following errors:</h3>
              <ul className="mt-2 text-sm text-red-700 list-disc list-inside">
                {validationErrors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Assessment Period */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Assessment Period</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="month" className="block text-sm font-medium text-gray-700 mb-2">
                Month
              </label>
              <select
                id="month"
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(0, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="year" className="block text-sm font-medium text-gray-700 mb-2">
                Year
              </label>
              <select
                id="year"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                {Array.from({ length: 5 }, (_, i) => {
                  const year = new Date().getFullYear() - i;
                  return (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>

        {/* BICEPS Principles */}
        {principles.map((principle) => (
          <div key={principle.principle} className={`bg-white shadow rounded-lg border-l-4 ${getPrincipleColor(principle.color)}`}>
            <div className="p-6">
              <div className="flex items-center mb-4">
                <span className="text-2xl mr-3">{principle.icon}</span>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {principle.name}
                  </h2>
                  <p className="text-gray-600 text-sm">{principle.description}</p>
                </div>
              </div>

              {/* Sub-categories */}
              <div className="space-y-6">
                {principle.subCategories.map((subCategory) => {
                  const rating = formData.ratings.find(r => 
                    r.principle === principle.principle && r.subCategory === subCategory.key
                  );

                  return (
                    <div key={`${principle.principle}-${subCategory.key}`} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 flex items-center">
                            {subCategory.name}
                            <HelpTooltip content={subCategory.description} />
                          </h3>
                          <p className="text-sm text-gray-600 mt-1">{subCategory.description}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Current Rating
                            <HelpTooltip content="How well is this need currently being met?" />
                          </label>
                          <select
                            value={rating?.currentRating || 'MEDIUM'}
                            onChange={(e) => handleRatingChange(principle.principle, subCategory.key, 'currentRating', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          >
                            <option value="HIGH">High</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="LOW">Low</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Importance
                            <HelpTooltip content="How important is this need to you personally?" />
                          </label>
                          <select
                            value={rating?.importance || 'MEDIUM'}
                            onChange={(e) => handleRatingChange(principle.principle, subCategory.key, 'importance', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          >
                            <option value="HIGH">High</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="LOW">Low</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Improvement Ideas (Optional)
                            <HelpTooltip content="What specific actions could improve this area?" />
                          </label>
                          <textarea
                            value={rating?.improvementIdeas || ''}
                            onChange={(e) => handleRatingChange(principle.principle, subCategory.key, 'improvementIdeas', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            rows={2}
                            placeholder={`Ideas for improving ${subCategory.name.toLowerCase()}...`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : (isEditing ? 'Update Assessment' : 'Create Assessment')}
          </button>
        </div>
      </form>
    </div>
  );
}