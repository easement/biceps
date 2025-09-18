'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '../../components/Layout';
import { apiUrl } from '../../config/api';

interface ImportStats {
  totalRows: number;
  validRows: number;
  errorRows: number;
  assessmentsToImport: number;
}

interface ImportError {
  row: number;
  field: string;
  value: string;
  message: string;
}

interface PreviewAssessment {
  userId?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  month: number;
  year: number;
  teamId?: string;
  ratings: Array<{
    principle: string;
    subCategory: string;
    currentRating: string;
    importance: string;
    alignment: string;
    improvementIdeas?: string;
  }>;
}

interface ImportPreview {
  success: boolean;
  preview: PreviewAssessment[];
  totalAssessments: number;
  errors: ImportError[];
  warnings: string[];
  stats: ImportStats;
}

interface ExecuteResult {
  success: boolean;
  message: string;
  stats: {
    created: number;
    updated: number;
    skipped: number;
    errors: number;
    usersMissingOrCreated: number;
  };
  errors: string[];
  warnings: string[];
}

export default function ImportPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executeResult, setExecuteResult] = useState<ExecuteResult | null>(null);
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreview(null);
      setExecuteResult(null);
      setError(null);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(apiUrl('/api/import/template'), {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error('Failed to download template');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'biceps_import_template.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading template:', error);
      setError('Failed to download template');
    }
  };

  const handlePreview = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const formData = new FormData();
      formData.append('csvFile', selectedFile);

      const response = await fetch(apiUrl('/api/import/preview'), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to preview import');
      }

      const result: ImportPreview = await response.json();
      setPreview(result);
    } catch (error) {
      console.error('Error previewing import:', error);
      setError(error instanceof Error ? error.message : 'Failed to preview import');
    } finally {
      setIsUploading(false);
    }
  };

  const handleExecute = async () => {
    if (!selectedFile) return;

    setIsExecuting(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const formData = new FormData();
      formData.append('csvFile', selectedFile);
      formData.append('overwriteExisting', overwriteExisting.toString());

      const response = await fetch(apiUrl('/api/import/execute'), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to execute import');
      }

      const result: ExecuteResult = await response.json();
      setExecuteResult(result);
      setPreview(null); // Clear preview after successful execution
    } catch (error) {
      console.error('Error executing import:', error);
      setError(error instanceof Error ? error.message : 'Failed to execute import');
    } finally {
      setIsExecuting(false);
    }
  };

  const resetImport = () => {
    setSelectedFile(null);
    setPreview(null);
    setExecuteResult(null);
    setError(null);
    setOverwriteExisting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Import BICEPS Data
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Import BICEPS assessment data from CSV files. Download our template to get started.
          </p>
        </div>

        {/* Template Download */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-blue-900 dark:text-blue-300 mb-2">
                📄 Download CSV Template
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-400">
                Use our CSV template to ensure your data is formatted correctly for import.
              </p>
            </div>
            <button
              onClick={handleDownloadTemplate}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Download Template
            </button>
          </div>
        </div>

        {/* File Upload */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Upload CSV File
          </h2>
          
          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
            <div className="mx-auto h-12 w-12 text-gray-400 text-4xl mb-4">📁</div>
            
            {selectedFile ? (
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Selected: {selectedFile.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-500"
                >
                  Choose different file
                </button>
              </div>
            ) : (
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  Select a CSV file to import BICEPS assessment data
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Choose File
                </button>
              </div>
            )}
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {selectedFile && (
            <div className="mt-6 flex justify-center">
              <button
                onClick={handlePreview}
                disabled={isUploading}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {isUploading ? 'Analyzing...' : 'Preview Import'}
              </button>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-8">
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Import Preview */}
        {preview && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Import Preview
            </h2>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {preview.stats.totalRows}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total Rows</div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {preview.stats.validRows}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Valid Rows</div>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {preview.stats.errorRows}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Error Rows</div>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {preview.stats.assessmentsToImport}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Assessments</div>
              </div>
            </div>

            {/* Warnings */}
            {preview.warnings.length > 0 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-6">
                <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-400 mb-2">
                  Warnings:
                </h3>
                <ul className="text-sm text-yellow-700 dark:text-yellow-300 list-disc list-inside">
                  {preview.warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Errors */}
            {preview.errors.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-400 mb-2">
                  Errors (must be fixed before import):
                </h3>
                <div className="max-h-40 overflow-y-auto">
                  {preview.errors.map((error, index) => (
                    <div key={index} className="text-sm text-red-700 dark:text-red-300 mb-1">
                      Row {error.row}: {error.message} (Field: {error.field}, Value: "{error.value}")
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sample Preview */}
            {preview.preview.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                  Sample Data (first {preview.preview.length} assessments):
                </h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          User
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          Period
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          Ratings
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {preview.preview.map((assessment, index) => (
                        <tr key={index} className="bg-white dark:bg-gray-800">
                          <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">
                            {assessment.email || `${assessment.firstName} ${assessment.lastName}`}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                            {assessment.month}/{assessment.year}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                            {assessment.ratings.length} ratings
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Execute Import */}
            {preview.success && preview.errors.length === 0 && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={overwriteExisting}
                        onChange={(e) => setOverwriteExisting(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Overwrite existing assessments
                      </span>
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      If unchecked, existing assessments for the same user/month/year will be skipped
                    </p>
                  </div>
                  <button
                    onClick={handleExecute}
                    disabled={isExecuting}
                    className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                  >
                    {isExecuting ? 'Importing...' : 'Execute Import'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Import Results */}
        {executeResult && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Import Results
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {executeResult.stats.created}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Created</div>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {executeResult.stats.updated}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Updated</div>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {executeResult.stats.skipped}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Skipped</div>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {executeResult.stats.errors}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Errors</div>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {executeResult.stats.usersMissingOrCreated}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Users Created</div>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-green-600 dark:text-green-400 font-medium">
                ✅ {executeResult.message}
              </p>
            </div>

            {executeResult.errors.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-400 mb-2">
                  Import Errors:
                </h3>
                <div className="max-h-40 overflow-y-auto">
                  {executeResult.errors.map((error, index) => (
                    <div key={index} className="text-sm text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-between">
              <button
                onClick={resetImport}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-600"
              >
                Import Another File
              </button>
              <button
                onClick={() => router.push('/assessments')}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                View Assessments
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
