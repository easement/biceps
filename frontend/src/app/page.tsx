'use client';

import { useState, useEffect } from 'react';

interface ApiResponse {
  status?: string;
  message?: string;
  database?: string;
  timestamp?: string;
}

interface DbTestResponse {
  message?: string;
  data?: {
    users: number;
    teams: number;
    assessments: number;
  };
}

export default function Home() {
  const [apiStatus, setApiStatus] = useState<ApiResponse | null>(null);
  const [dbData, setDbData] = useState<DbTestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkApiStatus = async () => {
      try {
        // Check health endpoint
        const healthResponse = await fetch('http://localhost:5001/health');
        const healthData = await healthResponse.json();
        setApiStatus(healthData);
        
        // Check database endpoint
        const dbResponse = await fetch('http://localhost:5001/api/test-db');
        const dbTestData = await dbResponse.json();
        setDbData(dbTestData);
        
        setError(null);
      } catch (err) {
        setError('Failed to connect to API');
        console.error('API connection error:', err);
      } finally {
        setLoading(false);
      }
    };

    checkApiStatus();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
                <div className="text-center mb-12">
                  <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
                    BICEPS
                  </h1>
                  <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
                    Framework Web Application
                  </p>
                  <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto mb-8">
                    Track ratings over time, visualize trends, and generate analytics using the BICEPS framework.
                  </p>
                  <div className="flex justify-center space-x-4">
                    <a
                      href="/login"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-md text-lg font-medium transition-colors"
                    >
                      Sign In
                    </a>
                    <a
                      href="/register"
                      className="bg-white hover:bg-gray-50 text-indigo-600 border border-indigo-600 px-6 py-3 rounded-md text-lg font-medium transition-colors"
                    >
                      Get Started
                    </a>
                  </div>
                </div>

        <div className="max-w-4xl mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
              System Status
            </h2>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-gray-700 dark:text-gray-300">Frontend (Next.js)</span>
                  <span className="text-green-600 font-medium">Running</span>
                </div>
                
                <div className="flex items-center space-x-3">
                  {loading ? (
                    <>
                      <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                      <span className="text-gray-700 dark:text-gray-300">Backend API</span>
                      <span className="text-yellow-600 font-medium">Checking...</span>
                    </>
                  ) : error ? (
                    <>
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-gray-700 dark:text-gray-300">Backend API</span>
                      <span className="text-red-600 font-medium">Error</span>
                    </>
                  ) : (
                    <>
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-gray-700 dark:text-gray-300">Backend API</span>
                      <span className="text-green-600 font-medium">Connected</span>
                    </>
                  )}
                </div>
                
                <div className="flex items-center space-x-3">
                  {loading ? (
                    <>
                      <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                      <span className="text-gray-700 dark:text-gray-300">Database</span>
                      <span className="text-yellow-600 font-medium">Checking...</span>
                    </>
                  ) : error ? (
                    <>
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-gray-700 dark:text-gray-300">Database</span>
                      <span className="text-red-600 font-medium">Error</span>
                    </>
                  ) : apiStatus?.database === 'Connected' ? (
                    <>
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-gray-700 dark:text-gray-300">Database</span>
                      <span className="text-green-600 font-medium">Connected</span>
                    </>
                  ) : (
                    <>
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-gray-700 dark:text-gray-300">Database</span>
                      <span className="text-red-600 font-medium">Disconnected</span>
                    </>
                  )}
                </div>
              </div>

              {apiStatus && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">API Response</h3>
                  <pre className="text-sm text-gray-600 dark:text-gray-300 overflow-x-auto">
                    {JSON.stringify(apiStatus, null, 2)}
                  </pre>
                </div>
              )}

              {dbData && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">Database Data</h3>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{dbData.data?.users}</div>
                      <div className="text-gray-600 dark:text-gray-300">Users</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600 dark:text-green-400">{dbData.data?.teams}</div>
                      <div className="text-gray-600 dark:text-gray-300">Teams</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{dbData.data?.assessments}</div>
                      <div className="text-gray-600 dark:text-gray-300">Assessments</div>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
                  <h3 className="font-medium text-red-900 dark:text-red-300 mb-2">Connection Error</h3>
                  <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
              Development Progress
            </h2>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300">Project Setup</span>
                <span className="text-green-600 font-medium">✓ Complete</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300">Frontend Framework</span>
                <span className="text-green-600 font-medium">✓ Complete</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300">Backend API</span>
                <span className="text-green-600 font-medium">✓ Complete</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300">Database Setup</span>
                <span className="text-green-600 font-medium">✓ Complete</span>
              </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-700 dark:text-gray-300">Authentication</span>
                        <span className="text-green-600 font-medium">✓ Complete</span>
                      </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
