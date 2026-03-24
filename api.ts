import Constants from 'expo-constants';

const API_BASE = Constants.expoConfig?.extra?.backendUrl;

interface ApiOptions {
  headers?: Record<string, string>;
  method?: string;
  body?: string;
}

interface ApiResponse {
  response: Response;
  data: any;
}

const apiCall = async (
  endpoint: string,
  options: ApiOptions = {}
): Promise<ApiResponse> => {
  try {
    const url = endpoint.startsWith('http')
      ? endpoint
      : `${API_BASE}/${endpoint}`;

    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      body: options.body,
    });

    let data = null;

    try {
      const text = await response.text();
      data = text ? JSON.parse(text) : null;
    } catch {
      console.log('⚠️ No JSON response');
    }

    return { response, data };
  } catch (error) {
    console.error('❌ API Error:', error);
    throw error;
  }
};

// ================= AUTH =================

const loginUser = (countryCode: string, dialNumber: string) =>
  apiCall(`v1/user/login?authType=PHONE&userType=PUBLISHER`, {
    method: 'POST',
    body: JSON.stringify({
      phoneNumber: { countryCode, dialNumber },
    }),
  });

const verifyOtp = (hash: string, otp: string) =>
  apiCall(`v1/user/verify-otp`, {
    method: 'POST',
    body: JSON.stringify({ hash, otp }),
  });

const resendOtp = (hash: string) =>
  apiCall(`v1/user/resend-otp`, {
    method: 'POST',
    body: JSON.stringify({ hash }),
  });

// ================= MEDIA =================

const uploadMedia = async (
  fileUri: string,
  mimeType: string,
  fileName: string,
  token: string
) => {
  try {
    const formData = new FormData();

    formData.append('file', {
      uri: fileUri,
      type: mimeType,
      name: fileName,
    } as any);

    const response = await fetch(`${API_BASE}/v1/media/upload`, {
      method: 'POST',
      body: formData,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    return { response, data };
  } catch (error) {
    console.error('❌ Media Upload API Error:', error);
    throw error;
  }
};

// ================= ADS =================

const createAdvertisement = (payload: any, token: string) => {
  console.log("📦 Advertisement Payload:", JSON.stringify(payload));

  return apiCall(`v1/advertisements/create`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const updateAdvertisement = (uid: string, payload: any, token: string) =>
  apiCall(`v1/advertisements/update/${uid}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

const deleteAdvertisement = (id: string, token: string) =>
  apiCall(`v1/advertisements/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

const fetchAdvertisements = (token: string) =>
  apiCall(`v1/advertisements`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// ================= CAMPAIGNS =================

const createCampaign = (payload: any, token: string) => {
  console.log("📦 Campaign Payload:", JSON.stringify(payload));
  return apiCall(`v1/ad-campaigns/create`, {
    method: 'POST',
    body: JSON.stringify(payload),
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

const deleteCampaign = (id: string, token: string) =>
  apiCall(`v1/ad-campaigns/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

const fetchPublishedAds = (uid: string, token: string) =>
  apiCall(`v1/ad-campaigns/user-uid/${uid}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// ================= COMPANIES =================

const fetchCompanies = (token: string) =>
  apiCall(`v1/company/PRODUCTS_SERVICES?all=yes`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// ================= EXPORTS =================

export {
  apiCall,
  loginUser,
  verifyOtp,
  resendOtp,
  uploadMedia,
  createAdvertisement,
  updateAdvertisement,
  deleteAdvertisement,
  createCampaign,
  deleteCampaign,
  fetchAdvertisements,
  fetchPublishedAds,
  fetchCompanies,
};

export default API_BASE;