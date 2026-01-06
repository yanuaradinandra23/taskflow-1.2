
// api.ts - Robust Offline-First Architecture
// Ensures data persists locally even when backend is 503 or unreachable.

const getBaseUrl = () => {
    let url = '/api';
    try {
        // @ts-ignore
        if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
            // @ts-ignore
            url = import.meta.env.VITE_API_URL;
        }
    } catch (e) {}
    url = url.replace(/\/$/, '');
    if (!url.endsWith('/api')) {
        url += '/api';
    }
    return url;
};

const BASE_URL = getBaseUrl();
const SESSION_KEY = 'tf_session_v25_savings'; 

const getCurrentUserId = (): string => {
    try {
        const profile = sessionStorage.getItem(SESSION_KEY);
        if (profile) {
            const user = JSON.parse(profile);
            return user.id || 'offline-user';
        }
    } catch (e) { return 'guest'; }
    return 'guest';
};

// --- LOCAL CACHE HELPERS ---
const getCacheKey = (endpoint: string) => {
    const userId = getCurrentUserId();
    // Aggressive normalization: remove leading/trailing slashes, query params
    const cleanKey = endpoint.replace(/^\/+|\/+$/g, '').split('?')[0].replace(/\//g, '_');
    return `tf_cache_${userId}_${cleanKey}`;
};

const getCachedData = (endpoint: string) => {
    try {
        const key = getCacheKey(endpoint);
        const data = localStorage.getItem(key);
        // console.log(`[Cache Read] ${key}:`, data ? 'Found' : 'Empty');
        return data ? JSON.parse(data) : null;
    } catch (e) { return null; }
};

const setCachedData = (endpoint: string, data: any) => {
    try {
        const key = getCacheKey(endpoint);
        localStorage.setItem(key, JSON.stringify(data));
        // console.log(`[Cache Write] ${key}`);
    } catch (e) { 
        console.warn("LocalStorage Quota Exceeded or Error", e);
    }
};

// Intelligent Local List Updater
const updateLocalList = (endpoint: string, newItem: any, method: 'POST' | 'PUT' | 'DELETE', idParam?: string) => {
    try {
        // Map singular endpoints to list endpoints (e.g., POST /goals -> update list /goals)
        let listEndpoint = endpoint;
        
        // Handle ID in URL for PUT/DELETE (e.g. /goals/123 -> parent is /goals)
        const parts = endpoint.replace(/^\/+|\/+$/g, '').split('/');
        
        // If DELETE/PUT and path has ID (e.g. goals/123), strip ID to get list path
        if (idParam || (method !== 'POST' && parts.length > 1)) {
             // Heuristic: If last part is UUID-ish or numeric, remove it
             // Simple check: remove last part if length > 1
             if (parts.length > 1) {
                 parts.pop(); 
                 listEndpoint = parts.join('/');
             }
        }

        let list = getCachedData(listEndpoint);
        if (!Array.isArray(list)) list = [];

        if (method === 'POST') {
            // Ensure ID exists
            if (!newItem.id) newItem.id = crypto.randomUUID();
            
            // Check if already exists to prevent dupes
            const exists = list.find((i: any) => i.id === newItem.id);
            if (!exists) {
                list = [newItem, ...list];
            }
        } else if (method === 'PUT') {
            const updateId = newItem.id || idParam || parts[parts.length -1];
            list = list.map((item: any) => item.id === updateId ? { ...item, ...newItem } : item);
        } else if (method === 'DELETE') {
            const idToDelete = idParam || endpoint.split('/').pop();
            list = list.filter((item: any) => item.id !== idToDelete);
        }

        setCachedData(listEndpoint, list);
        return list;
    } catch (e) { 
        console.warn("Local update failed", e);
        return []; 
    }
};

const fetchWithTimeout = async (endpoint: string, options: RequestInit = {}) => {
    const { timeout = 5000 } = options as any; // Shorter timeout for faster offline switch
    
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.substring(1) : endpoint;
    const url = `${BASE_URL}/${cleanEndpoint}`;

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    
    const userId = getCurrentUserId();
    
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'Pragma': 'no-cache', 
        ...(options.headers || {}),
        'x-user-id': userId
    };

    // Prepare payload for local update
    let payload = {};
    if (options.body && typeof options.body === 'string') {
        try { payload = JSON.parse(options.body); } catch(e) {}
    }

    try {
      // 1. Try Network
      const response = await fetch(url, { ...options, headers, signal: controller.signal });
      clearTimeout(id);

      // 2. Handle Offline/Server Errors
      if (!response.ok) {
          if (response.status === 503 || response.status === 500) {
              throw new Error(`OfflineFallbackTrigger: ${response.status}`);
          }
          const errText = await response.text();
          throw new Error(`Server Error ${response.status}: ${errText}`);
      }
      
      // 3. SUCCESS: Write-Through Caching
      if (options.method === 'GET' || !options.method) {
          const data = await response.clone().json();
          // Important: Only overwrite cache if server returns valid data
          if(Array.isArray(data) || typeof data === 'object') {
             setCachedData(cleanEndpoint, data);
          }
          return response;
      } else {
          // For write ops, update local list based on server response 
          try {
              const responseData = await response.clone().json();
              const finalItem = { ...payload, ...responseData };
              const idFromUrl = cleanEndpoint.split('/').pop();
              updateLocalList(cleanEndpoint, finalItem, options.method as any, idFromUrl);
          } catch (e) {
              const idFromUrl = cleanEndpoint.split('/').pop();
              updateLocalList(cleanEndpoint, payload, options.method as any, idFromUrl);
          }
          return response;
      }

    } catch (error: any) {
      clearTimeout(id);
      
      // Scanner exception: Cannot simulate AI offline
      const isScanner = cleanEndpoint.includes('scanner') || cleanEndpoint.includes('analyze');
      if (isScanner) throw error;

      console.debug(`🌐 Offline Mode: Handling ${cleanEndpoint} locally.`);

      // 4. OFFLINE FALLBACK
      
      // GET: Return cached
      if (!options.method || options.method === 'GET') {
          const cached = getCachedData(cleanEndpoint);
          const isList = !cleanEndpoint.includes('journal') && !cleanEndpoint.includes('config');
          // If no cache, return empty array for lists to prevent UI crashes
          const finalData = cached || (isList ? [] : null);
          
          return {
              ok: true,
              status: 200,
              json: async () => finalData,
              text: async () => JSON.stringify(finalData)
          } as Response;
      }

      // WRITE: Simulate
      const idFromUrl = cleanEndpoint.split('/').pop();
      if (options.method === 'POST' && !(payload as any).id) {
          (payload as any).id = crypto.randomUUID();
      }
      
      // Update local storage
      updateLocalList(cleanEndpoint, payload, options.method as any, idFromUrl);

      // Fake success response
      return {
          ok: true,
          status: 200,
          json: async () => payload, 
          text: async () => JSON.stringify(payload)
      } as Response;
    }
};

const realApi = {
  get: async <T>(endpoint: string): Promise<T> => {
    const response = await fetchWithTimeout(endpoint);
    return response.json();
  },

  post: async <T>(endpoint: string, data: any): Promise<T> => {
    const response = await fetchWithTimeout(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  put: async <T>(endpoint: string, data: any): Promise<T> => {
    const response = await fetchWithTimeout(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.json();
  },

  delete: async (endpoint: string): Promise<void> => {
    await fetchWithTimeout(endpoint, {
      method: 'DELETE',
    });
  }
};

export const api = {
    get: async <T>(endpoint: string): Promise<T> => await realApi.get(endpoint),
    post: async <T>(endpoint: string, data: any): Promise<T> => await realApi.post(endpoint, data),
    put: async <T>(endpoint: string, data: any): Promise<T> => await realApi.put(endpoint, data),
    delete: async (endpoint: string): Promise<void> => await realApi.delete(endpoint)
};
