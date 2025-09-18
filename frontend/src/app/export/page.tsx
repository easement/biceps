'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '../../components/Layout';
import { apiUrl } from '../../config/api';

interface ExportOptions {
  formats: string[];
  types: string[];
  principles: string[];
  subCategories: string[];
  dateRange: {
    earliest: string;
    latest: string;
  };
  permissions: {
    canExportOwn: boolean;
    canExportTeam: boolean;
    canExportAll: boolean;
  };
}

interface Team {
  id: string;
  name: string;
  description: string;
  memberCount: number;
}

export default function ExportPage() {
  const [options, setOptions] = useState<ExportOptions | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [exportType, setExportType] = useState<'my' | 'team' | 'all'>('my');
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [type, setType] = useState<'detailed' | 'summary'>('detailed');
  const [includeUserInfo, setIncludeUserInfo] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedPrinciples, setSelectedPrinciples] = useState<string[]>([]);
  const [selectedSubCategories, setSelectedSubCategories] = useState<string[]>([]);

  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        const [optionsRes, teamsRes] = await Promise.all([
          fetch(apiUrl('/api/export/options'), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(apiUrl('/api/teams'), {
            headers: { 'Authorization': `Bearer ${token}` }
          }).catch(() => ({ ok: false })) // Teams might not be accessible for individuals
        ]);

        if (!optionsRes.ok) {
          throw new Error('Failed to fetch export options');
        }

        const optionsData = await optionsRes.json();
        setOptions(optionsData);

        // Set default date range
        if (optionsData.dateRange.earliest) {
          setStartDate(optionsData.dateRange.earliest.split('T')[0]);
        }
        if (optionsData.dateRange.latest) {
          setEndDate(optionsData.dateRange.latest.split('T')[0]);
        }

        // Fetch teams if user has permission
        if (teamsRes.ok && optionsData.permissions.canExportTeam) {
          const teamsData = await teamsRes.json();
          setTeams(teamsData.teams || []);
        }

      } catch (error) {
        console.error('Error fetching export data:', error);
        setError(error instanceof Error ? error.message : 'Failed to load export options');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [router]);

  const handlePrincipleToggle = (principle: string) => {
    setSelectedPrinciples(prev => 
      prev.includes(principle)
        ? prev.filter(p => p !== principle)
        : [...prev, principle]
    );
  };

  const handleSubCategoryToggle = (subCategory: string) => {
    setSelectedSubCategories(prev => 
      prev.includes(subCategory)
        ? prev.filter(sc => sc !== subCategory)
        : [...prev, subCategory]
    );
  };

  const handleExport = async () => {
    if (!options) return;

    setExporting(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      // Build query parameters
      const params = new URLSearchParams();
      params.set('format', format);
      params.set('type', type);
      
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (selectedPrinciples.length > 0) params.set('principles', selectedPrinciples.join(','));
      if (selectedSubCategories.length > 0) params.set('subCategories', selectedSubCategories.join(','));
      
      if (exportType === 'team' || exportType === 'all') {
        params.set('includeUserInfo', includeUserInfo.toString());
      }

      // Determine API endpoint
      let endpoint = '';
      if (exportType === 'my') {
        endpoint = `/api/export/my-assessments?${params.toString()}`;
      } else if (exportType === 'team' && selectedTeam) {
        endpoint = `/api/export/team/${selectedTeam}?${params.toString()}`;
      } else if (exportType === 'all') {
        endpoint = `/api/export/all-assessments?${params.toString()}`;
      } else {
        throw new Error('Please select a team for team export');
      }

      const response = await fetch(apiUrl(endpoint), {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Export failed');
      }

      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Get filename from response headers or generate one
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `biceps_export_${Date.now()}.${format}`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

    } catch (error) {
      console.error('Error exporting data:', error);
      setError(error instanceof Error ? error.message : 'Export failed');
    } finally {
      setExporting(false);
    }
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

  if (!options) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-red-500 text-center p-4 border border-red-300 rounded-md">
            <p className="font-bold">Error:</p>
            <p>{error || 'Failed to load export options'}</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Export BICEPS Data
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Export your BICEPS assessment data in CSV or JSON format for analysis or backup.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
            Export Configuration
          </h2>

          {/* Export Scope */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Export Scope
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="exportType"
                  value="my"
                  checked={exportType === 'my'}
                  onChange={(e) => setExportType(e.target.value as 'my' | 'team' | 'all')}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  My Assessments Only
                </span>
              </label>
              
              {options.permissions.canExportTeam && (
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="exportType"
                    value="team"
                    checked={exportType === 'team'}
                    onChange={(e) => setExportType(e.target.value as 'my' | 'team' | 'all')}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Team Assessments
                  </span>
                </label>
              )}
              
              {options.permissions.canExportAll && (
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="exportType"
                    value="all"
                    checked={exportType === 'all'}
                    onChange={(e) => setExportType(e.target.value as 'my' | 'team' | 'all')}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    All Assessments (Admin)
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* Team Selection */}
          {exportType === 'team' && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Select Team
              </label>
              <select
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                required
              >
                <option value="">Select a team...</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} ({team.memberCount} members)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Format and Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as 'csv' | 'json')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="csv">CSV (Excel compatible)</option>
                <option value="json">JSON (structured data)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Detail Level
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'detailed' | 'summary')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="detailed">Detailed (all ratings)</option>
                <option value="summary">Summary (averages only)</option>
              </select>
            </div>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Start Date (optional)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                End Date (optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>

          {/* Include User Info */}
          {(exportType === 'team' || exportType === 'all') && (
            <div className="mb-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={includeUserInfo}
                  onChange={(e) => setIncludeUserInfo(e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Include user information (names, emails)
                </span>
              </label>
            </div>
          )}

          {/* Principles Filter */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              BICEPS Principles (optional filter)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {options.principles.map((principle) => (
                <label key={principle} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedPrinciples.includes(principle)}
                    onChange={() => handlePrincipleToggle(principle)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {principle.charAt(0) + principle.slice(1).toLowerCase()}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Sub-Categories Filter */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Sub-Categories (optional filter)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-40 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded-md p-3">
              {options.subCategories.map((subCategory) => (
                <label key={subCategory} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedSubCategories.includes(subCategory)}
                    onChange={() => handleSubCategoryToggle(subCategory)}
                    className="mr-2"
                  />
                  <span className="text-xs text-gray-700 dark:text-gray-300">
                    {subCategory.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
              <p className="text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Export Button */}
          <div className="flex justify-end">
            <button
              onClick={handleExport}
              disabled={exporting || (exportType === 'team' && !selectedTeam)}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exporting ? (
                <>
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                  Exporting...
                </>
              ) : (
                `Export ${format.toUpperCase()}`
              )}
            </button>
          </div>
        </div>

        {/* Info Panel */}
        <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-900 dark:text-blue-300 mb-3">
            📊 Export Information
          </h3>
          <div className="text-sm text-blue-700 dark:text-blue-400 space-y-2">
            <p><strong>CSV Format:</strong> Compatible with Excel, Google Sheets, and other spreadsheet applications.</p>
            <p><strong>JSON Format:</strong> Structured data format ideal for programming and data analysis tools.</p>
            <p><strong>Detailed Export:</strong> Includes all individual ratings and sub-categories.</p>
            <p><strong>Summary Export:</strong> Provides aggregated averages by BICEPS principle.</p>
            <p><strong>Date Range:</strong> Filter assessments by creation date (leave empty for all dates).</p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
