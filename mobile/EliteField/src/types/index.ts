/**
 * types/index.ts — EliteField App
 * Tipos TypeScript para MetanoSRGAN Elite v3.6
 */

// ─── Detección de Metano ──────────────────────────────────────────────────────
export interface MethaneDetection {
  id?: string;
  nombre: string;
  lat: number;
  lon: number;
  tipo: string;
  operador: string;
  ch4_ppb_total: number;
  ch4_ppb_anomaly: number;
  elite_score: number;
  flujo_kg_h: number;
  perdida_usd_dia: number;
  co2e_ton_year: number;
  certificacion_espectral: 'CERTIFICADO' | 'NO_CERTIFICADO';
  methane_index: number;
  fuente: string;
  timestamp: string;
  sr_applied?: boolean;
  sr_resolution_m?: number;
  sr_ch4_peak_ppb?: number;
  pluma_direccion?: string;
  pluma_distancia_km?: number;
}

// ─── Ticket de Intervención ───────────────────────────────────────────────────
export type TicketStatus = 'PENDIENTE' | 'EN_CAMPO' | 'CERRADO' | 'CANCELADO';
export type TicketPriority = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';

export interface InterventionTicket {
  id: string;
  nombre_activo: string;
  operador: string;
  tipo_activo: string;
  lat: number;
  lon: number;
  elite_score: number;
  prioridad: TicketPriority;
  estado: TicketStatus;
  fecha_creacion: string;
  fecha_actualizacion?: string;
  asignado_a?: string;
  notas?: string;
  ch4_ppb: number;
  flujo_kg_h: number;
  perdida_usd_dia: number;
  acciones_recomendadas: string[];
  fotos?: string[];
}

// ─── Estado del Sistema ───────────────────────────────────────────────────────
export interface SystemStatus {
  version: string;
  system_status: string;
  last_execution: string;
  next_check: string;
  last_results: {
    total_alertas: number;
    alertas_elite: number;
    elite_score_max: number;
    perdida_usd_dia: number;
    co2e_ton_year: number;
  };
  data_source: string;
  resolution_m: number;
}

// ─── Usuario ──────────────────────────────────────────────────────────────────
export type UserRole = 'admin' | 'operador' | 'viewer';

export interface User {
  username: string;
  role: UserRole;
  full_name: string;
  email: string;
  permissions: {
    can_read: boolean;
    can_write: boolean;
    can_admin: boolean;
  };
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// ─── Navegación ───────────────────────────────────────────────────────────────
export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Map: undefined;
  Tickets: undefined;
  Alerts: undefined;
  Profile: undefined;
};

export type TicketsStackParamList = {
  TicketsList: undefined;
  TicketDetail: { ticketId: string };
  TicketUpdate: { ticketId: string };
};

// ─── API Response ─────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

// ─── Notificación Push ────────────────────────────────────────────────────────
export interface PushNotification {
  id: string;
  title: string;
  body: string;
  data?: {
    type: 'elite_alert' | 'ticket_update' | 'system_status';
    detection?: MethaneDetection;
    ticket?: InterventionTicket;
  };
  timestamp: string;
  read: boolean;
}

// ─── Estadísticas ─────────────────────────────────────────────────────────────
export interface SystemStats {
  period_days: number;
  total_detections: number;
  avg_score: number;
  max_score: number;
  total_loss_usd: number;
  total_co2e: number;
  avg_ch4_ppb: number;
  elite_alerts: number;
  total_tickets: number;
}

// ─── Reporte de Campo ─────────────────────────────────────────────────────────
export interface FieldReport {
  ticket_id: string;
  operador_nombre: string;
  fecha_inspeccion: string;
  ubicacion_gps: { lat: number; lon: number };
  fuga_confirmada: boolean;
  descripcion: string;
  acciones_tomadas: string;
  fotos: string[];
  estado_final: TicketStatus;
}
