
// This file is deprecated.
// The application now uses a robust API service with Write-Through Caching (services/api.ts).
// No hardcoded mock data is used.

export const getMockData = (endpoint: string, method: string, payload: any): any => {
    console.warn("Mock Data accessed unexpectedly. Please check API connection.");
    return [];
};
