'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Layout from '../../components/Layout';

interface Team {
  id: string;
  name: string;
  description: string;
  manager: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  members: Array<{
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      role: string;
    };
  }>;
  _count: {
    members: number;
    assessments: number;
  };
}

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTeamsData();
  }, []);

  const fetchTeamsData = async () => {
    try {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      if (userData) {
        setUser(JSON.parse(userData));
      }

      const response = await fetch('http://localhost:5001/api/teams/my-teams', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (response.ok) {
        setTeams(data.teams);
      } else {
        setError(data.message || 'Failed to fetch teams');
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const canCreateTeam = user?.role === 'MANAGER' || user?.role === 'ADMIN';

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading teams...</p>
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
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Teams</h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Manage your team memberships and view team assessments
            </p>
          </div>
          {canCreateTeam && (
            <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
              👥 Create Team
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
            <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Teams List */}
        {teams.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 text-gray-400">
              👥
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No teams yet</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {canCreateTeam 
                ? 'Create a team to start collaborating with others.'
                : 'You are not currently a member of any teams.'
              }
            </p>
            {canCreateTeam && (
              <div className="mt-6">
                <button className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                  👥 Create Your First Team
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teams.map((team) => (
              <div key={team.id} className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {team.name}
                  </h3>
                  <div className="flex space-x-2">
                    {(user?.role === 'MANAGER' || user?.role === 'ADMIN') && (
                      <Link 
                        href={`/teams/${team.id}/analytics`}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-500 text-sm font-medium"
                      >
                        📊 Analytics
                      </Link>
                    )}
                    <Link
                      href={`/teams/${team.id}`}
                      className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 text-sm font-medium"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
                
                {team.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {team.description}
                  </p>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Manager:</span>
                    <span className="text-gray-900 dark:text-white">
                      {team.manager.firstName} {team.manager.lastName}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Members:</span>
                    <span className="text-gray-900 dark:text-white">
                      {team._count.members} member{team._count.members !== 1 ? 's' : ''}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Assessments:</span>
                    <span className="text-gray-900 dark:text-white">
                      {team._count.assessments} assessment{team._count.assessments !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {/* Team Members Preview */}
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Team Members:</p>
                  <div className="flex -space-x-2">
                    {team.members.slice(0, 5).map((member, index) => (
                      <div
                        key={member.user.id}
                        className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-medium border-2 border-white dark:border-gray-800"
                        title={`${member.user.firstName} ${member.user.lastName}`}
                      >
                        {member.user.firstName[0]}{member.user.lastName[0]}
                      </div>
                    ))}
                    {team.members.length > 5 && (
                      <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center text-white text-xs font-medium border-2 border-white dark:border-gray-800">
                        +{team.members.length - 5}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Team Management Info */}
        {user?.role === 'MANAGER' || user?.role === 'ADMIN' ? (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
            <h3 className="text-lg font-medium text-blue-900 dark:text-blue-300 mb-2">
              Team Management
            </h3>
            <p className="text-sm text-blue-700 dark:text-blue-400 mb-4">
              As a {user.role.toLowerCase()}, you can create and manage teams, invite members, and view team assessment analytics.
            </p>
            <div className="flex space-x-4">
              <button className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 dark:text-blue-300 dark:bg-blue-800 dark:hover:bg-blue-700">
                👥 Create Team
              </button>
              <button className="inline-flex items-center px-3 py-2 border border-blue-300 text-sm font-medium rounded-md text-blue-700 bg-white hover:bg-blue-50 dark:text-blue-300 dark:bg-blue-900 dark:hover:bg-blue-800">
                📊 Team Analytics
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Want to Create Teams?
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Team creation is available for managers and administrators. Contact your administrator to request team management privileges.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
