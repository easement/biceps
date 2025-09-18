export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001';

export const apiUrl = (endpoint: string) => `${API_BASE_URL}${endpoint}`;
