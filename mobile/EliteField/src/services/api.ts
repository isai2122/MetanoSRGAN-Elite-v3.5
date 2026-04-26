/**
 * services/api.ts — EliteField App
 * Servicio de comunicación con la API REST de MetanoSRGAN Elite v3.6
 */

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import {
  LoginResponse,
  MethaneDetection,
  InterventionTicket,
  SystemStatus,
  SystemStats,
  FieldReport,
  ApiResponse,
} from '../types';

// ─── Configuración ────────────────────────────────────────────────────────────
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';
const TOKEN_KEY = 'elitefield_access_token';
const REFRESH_TOKEN_KEY = 'elitefield_refresh_token';

// ─── Cliente Axios ────────────────────────────────────────────────────────────
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'X-Client': 'EliteField-Mobile/1.0',
  },
});

// Interceptor: agregar token a cada request
apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: manejar token expirado (401 → refresh)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
        if (refreshToken) {
          const resp = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
            refresh_token: refreshToken,
          });
          const newToken = resp.data.access_token;
          await SecureStore.setItemAsync(TOKEN_KEY, newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // Refresh falló — limpiar tokens
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      }
    }
    return Promise.reject(error);
  }
);

// ─── Servicio de Autenticación ────────────────────────────────────────────────
export const authService = {
  async login(username: string, password: string): Promise<LoginResponse> {
    const resp = await apiClient.post<LoginResponse>('/api/auth/login', {
      username,
      password,
    });
    const { access_token, refresh_token } = resp.data;
    await SecureStore.setItemAsync(TOKEN_KEY, access_token);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refresh_token);
    return resp.data;
  },

  async logout(): Promise<void> {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
      await apiClient.post('/api/auth/logout', {
        access_token: token,
        refresh_token: refreshToken,
      });
    } catch (e) {
      // Ignorar errores de logout
    } finally {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    }
  },

  async isAuthenticated(): Promise<boolean> {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    return !!token;
  },

  async getStoredToken(): Promise<string | null> {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
};

// ─── Servicio de Detecciones ──────────────────────────────────────────────────
export const detectionsService = {
  async getLatest(limit: number = 20): Promise<MethaneDetection[]> {
    const resp = await apiClient.get<MethaneDetection[]>('/api/detections/latest', {
      params: { limit },
    });
    return resp.data;
  },

  async getEliteAlerts(threshold: number = 80): Promise<MethaneDetection[]> {
    const resp = await apiClient.get<MethaneDetection[]>('/api/detections/elite', {
      params: { threshold },
    });
    return resp.data;
  },

  async getByAsset(nombre: string, daysBack: number = 30): Promise<MethaneDetection[]> {
    const resp = await apiClient.get<MethaneDetection[]>(`/api/detections/asset/${nombre}`, {
      params: { days_back: daysBack },
    });
    return resp.data;
  },

  async triggerPipeline(): Promise<{ message: string; job_id: string }> {
    const resp = await apiClient.post('/api/pipeline/run');
    return resp.data;
  },
};

// ─── Servicio de Tickets ──────────────────────────────────────────────────────
export const ticketsService = {
  async getAll(status?: string): Promise<InterventionTicket[]> {
    const resp = await apiClient.get<InterventionTicket[]>('/api/tickets', {
      params: status ? { status } : undefined,
    });
    return resp.data;
  },

  async getById(ticketId: string): Promise<InterventionTicket> {
    const resp = await apiClient.get<InterventionTicket>(`/api/tickets/${ticketId}`);
    return resp.data;
  },

  async updateStatus(
    ticketId: string,
    status: string,
    notes: string = ''
  ): Promise<InterventionTicket> {
    const resp = await apiClient.patch<InterventionTicket>(`/api/tickets/${ticketId}/status`, {
      estado: status,
      notas: notes,
    });
    return resp.data;
  },

  async submitFieldReport(report: FieldReport): Promise<{ message: string }> {
    const resp = await apiClient.post('/api/tickets/field-report', report);
    return resp.data;
  },
};

// ─── Servicio del Sistema ─────────────────────────────────────────────────────
export const systemService = {
  async getStatus(): Promise<SystemStatus> {
    const resp = await apiClient.get<SystemStatus>('/api/status');
    return resp.data;
  },

  async getStats(daysBack: number = 30): Promise<SystemStats> {
    const resp = await apiClient.get<SystemStats>('/api/stats', {
      params: { days_back: daysBack },
    });
    return resp.data;
  },

  async healthCheck(): Promise<{ status: string; version: string }> {
    const resp = await apiClient.get('/api/health');
    return resp.data;
  },
};

export default apiClient;
