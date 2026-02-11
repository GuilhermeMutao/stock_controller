import axios from 'axios';
import * as FileSystem from 'expo-file-system';

// Use your computer's local IP for mobile testing
// Replace with your actual IP address when testing on physical device
const API_BASE_URL = 'http://10.0.2.2:3001'; // Android emulator
// const API_BASE_URL = 'http://localhost:3001'; // iOS simulator
// const API_BASE_URL = 'http://YOUR_IP:3001'; // Physical device

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  expiration: string;
  exchangeRates: Record<string, number>;
  pricesInCurrencies: Record<string, number>;
  uploadId: string;
  createdAt: string;
}

export interface Upload {
  id: string;
  filename: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  totalRows: number;
  processedRows: number;
  failedRows: number;
  createdAt: string;
  completedAt: string | null;
  errorMessage?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProductFilters {
  name?: string;
  minPrice?: number;
  maxPrice?: number;
  expirationFrom?: string;
  expirationTo?: string;
  sortBy?: 'name' | 'price' | 'expiration' | 'createdAt';
  sortOrder?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
  uploadId?: string;
}

export const uploadCsv = async (
  fileUri: string,
  fileName: string,
  onProgress?: (progress: number) => void
): Promise<{ uploadId: string }> => {
  const formData = new FormData();
  
  formData.append('file', {
    uri: fileUri,
    type: 'text/csv',
    name: fileName,
  } as any);

  const response = await api.post('/api/products/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(progress);
      }
    },
  });

  return response.data;
};

export const getUploadProgress = async (uploadId: string) => {
  const response = await api.get(`/api/products/upload/${uploadId}/progress`);
  return response.data;
};

export const getProducts = async (
  filters: ProductFilters
): Promise<PaginatedResponse<Product>> => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.append(key, String(value));
    }
  });

  const response = await api.get(`/api/products?${params.toString()}`);
  return response.data;
};

export const getUploads = async (): Promise<Upload[]> => {
  const response = await api.get('/api/products/uploads');
  return response.data;
};

export const deleteUpload = async (uploadId: string): Promise<void> => {
  await api.delete(`/api/products/upload/${uploadId}`);
};
