// Simple API configuration - no complex detection
const API_BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

const apiCall = async (endpoint, options = {}) => {
  try {
    const url = endpoint;
    console.log('🌐 API Call:', url);

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.json();
    console.log('📥 API Response:', response.status, data);

    return { response, data };
  } catch (error) {
    console.error('❌ API Error:', error);
    throw error;
  }
};

export { apiCall };
export default API_BASE;
