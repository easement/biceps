'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '../../components/Layout';
import { apiUrl } from '../../config/api';

interface PrivacyPolicy {
  version: string;
  lastUpdated: string;
  dataController: {
    name: string;
    contact: string;
  };
  dataProcessing: {
    purpose: string;
    legalBasis: string;
    dataTypes: string[];
    retentionPeriod: string;
    sharing: string;
  };
  userRights: {
    access: string;
    rectification: string;
    erasure: string;
    portability: string;
    objection: string;
    restriction: string;
  };
  contact: {
    email: string;
    dataProtectionOfficer: string;
  };
}

interface ConsentStatus {
  userId: string;
  consent: {
    hasConsent: boolean;
    consentDate?: string;
    consentVersion?: string;
  };
}

export default function PrivacyPage() {
  const [policy, setPolicy] = useState<PrivacyPolicy | null>(null);
  const [consent, setConsent] = useState<ConsentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteOptions, setDeleteOptions] = useState({
    includeAssessments: true,
    includeTeamMemberships: false,
    includeAllData: false,
    reason: ''
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        const token = localStorage.getItem('token');
        
        const [policyRes, consentRes] = await Promise.all([
          fetch(apiUrl('/api/gdpr/privacy-policy')),
          token ? fetch(apiUrl('/api/gdpr/consent-status'), {
            headers: { 'Authorization': `Bearer ${token}` }
          }) : Promise.resolve(null)
        ]);

        if (!policyRes.ok) {
          throw new Error('Failed to fetch privacy policy');
        }

        const policyData = await policyRes.json();
        setPolicy(policyData);

        if (consentRes && consentRes.ok) {
          const consentData = await consentRes.json();
          setConsent(consentData);
        }

      } catch (error) {
        console.error('Error fetching privacy data:', error);
        setError(error instanceof Error ? error.message : 'Failed to load privacy information');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const handleExportData = async (format: 'csv' | 'json') => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const response = await fetch(apiUrl('/api/gdpr/export-my-data'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          format,
          includeAssessments: true,
          includeTeamMemberships: true
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to export data');
      }

      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `my_biceps_data_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

    } catch (error) {
      console.error('Error exporting data:', error);
      setError(error instanceof Error ? error.message : 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteData = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      const response = await fetch(apiUrl('/api/gdpr/delete-my-data'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...deleteOptions,
          confirmDeletion: true
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete data');
      }

      const result = await response.json();
      
      // Show success message and redirect
      alert(`Data deletion completed successfully!\n\nDeleted items:\n- Assessments: ${result.deletedItems.assessments}\n- Team memberships: ${result.deletedItems.teamMemberships}\n- User account: ${result.deletedItems.user ? 'Yes' : 'No'}`);
      
      if (deleteOptions.includeAllData) {
        // User account was deleted, logout
        localStorage.removeItem('token');
        router.push('/');
      } else {
        setShowDeleteConfirm(false);
      }

    } catch (error) {
      console.error('Error deleting data:', error);
      setError(error instanceof Error ? error.message : 'Failed to delete data');
    } finally {
      setIsDeleting(false);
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

  if (!policy) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-red-500 text-center p-4 border border-red-300 rounded-md">
            <p className="font-bold">Error:</p>
            <p>{error || 'Failed to load privacy policy'}</p>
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
            Privacy & Data Protection
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Your privacy rights and data protection information
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-8">
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Your Rights */}
        {consent && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              🔒 Your Data Rights
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Export Data */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                  📤 Export Your Data
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Download all your personal data in a portable format (GDPR Article 15 & 20)
                </p>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleExportData('json')}
                    disabled={isExporting}
                    className="px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isExporting ? 'Exporting...' : 'Export JSON'}
                  </button>
                  <button
                    onClick={() => handleExportData('csv')}
                    disabled={isExporting}
                    className="px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 disabled:opacity-50"
                  >
                    {isExporting ? 'Exporting...' : 'Export CSV'}
                  </button>
                </div>
              </div>

              {/* Delete Data */}
              <div className="border border-red-200 dark:border-red-700 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                  🗑️ Delete Your Data
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Request deletion of your personal data (GDPR Article 17 - Right to be Forgotten)
                </p>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="px-3 py-2 bg-red-600 text-white text-sm rounded-md hover:bg-red-700"
                >
                  Request Deletion
                </button>
              </div>
            </div>

            {/* Consent Status */}
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <h3 className="font-medium text-green-900 dark:text-green-300 mb-2">
                ✅ Consent Status
              </h3>
              <p className="text-sm text-green-700 dark:text-green-400">
                Consent given: {consent.consent.hasConsent ? 'Yes' : 'No'}
                {consent.consent.consentDate && (
                  <span> on {new Date(consent.consent.consentDate).toLocaleDateString()}</span>
                )}
              </p>
              <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                Version: {consent.consent.consentVersion || '1.0'}
              </p>
            </div>
          </div>
        )}

        {/* Privacy Policy */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            📋 Privacy Policy
          </h2>
          
          <div className="space-y-6">
            {/* Data Controller */}
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white mb-2">Data Controller</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {policy.dataController.name}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Contact: {policy.dataController.contact}
              </p>
            </div>

            {/* Data Processing */}
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white mb-2">How We Process Your Data</h3>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <p><strong>Purpose:</strong> {policy.dataProcessing.purpose}</p>
                <p><strong>Legal Basis:</strong> {policy.dataProcessing.legalBasis}</p>
                <p><strong>Retention Period:</strong> {policy.dataProcessing.retentionPeriod}</p>
                <p><strong>Data Sharing:</strong> {policy.dataProcessing.sharing}</p>
              </div>
              
              <div className="mt-3">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Data Types We Collect:</p>
                <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  {policy.dataProcessing.dataTypes.map((type, index) => (
                    <li key={index}>{type}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* User Rights */}
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white mb-2">Your Rights</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(policy.userRights).map(([right, description]) => (
                  <div key={right} className="bg-gray-50 dark:bg-gray-700 p-3 rounded-md">
                    <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                      {right.replace(/([A-Z])/g, ' $1').trim()}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact Information */}
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white mb-2">Contact Us</h3>
              <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <p><strong>Privacy Questions:</strong> {policy.contact.email}</p>
                <p><strong>Data Protection Officer:</strong> {policy.contact.dataProtectionOfficer}</p>
              </div>
            </div>

            {/* Version Info */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <p className="text-xs text-gray-500 dark:text-gray-500">
                Privacy Policy Version {policy.version} - Last updated: {policy.lastUpdated}
              </p>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  ⚠️ Delete Your Data
                </h3>
                
                <div className="space-y-4 mb-6">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    This action will permanently delete your selected data. Please choose what to delete:
                  </p>
                  
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={deleteOptions.includeAssessments}
                        onChange={(e) => setDeleteOptions(prev => ({ ...prev, includeAssessments: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Delete all my assessments and ratings
                      </span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={deleteOptions.includeTeamMemberships}
                        onChange={(e) => setDeleteOptions(prev => ({ ...prev, includeTeamMemberships: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Remove me from all teams
                      </span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={deleteOptions.includeAllData}
                        onChange={(e) => setDeleteOptions(prev => ({ ...prev, includeAllData: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="text-sm text-red-700 dark:text-red-300 font-medium">
                        Delete my entire account (irreversible)
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Reason for deletion (optional):
                    </label>
                    <textarea
                      value={deleteOptions.reason}
                      onChange={(e) => setDeleteOptions(prev => ({ ...prev, reason: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      rows={2}
                      placeholder="Why are you deleting your data?"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteData}
                    disabled={isDeleting || (!deleteOptions.includeAssessments && !deleteOptions.includeTeamMemberships && !deleteOptions.includeAllData)}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 text-sm"
                  >
                    {isDeleting ? 'Deleting...' : 'Confirm Deletion'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
