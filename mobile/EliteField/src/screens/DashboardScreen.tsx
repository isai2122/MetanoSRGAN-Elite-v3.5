/**
 * screens/DashboardScreen.tsx — EliteField App
 * Pantalla principal: resumen del sistema, alertas activas y métricas clave.
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { detectionsService, systemService } from '../services/api';
import { MethaneDetection, SystemStatus, SystemStats } from '../types';

const { width } = Dimensions.get('window');

// ─── Colores del sistema ──────────────────────────────────────────────────────
const COLORS = {
  background: '#0A0E1A',
  card: '#141829',
  cardBorder: '#1E2640',
  primary: '#00D4FF',
  danger: '#FF3B3B',
  warning: '#FF8C00',
  success: '#00CC66',
  text: '#FFFFFF',
  textSecondary: '#8B9CC8',
  elite: '#FFD700',
};

// ─── Componente: Tarjeta de Métrica ───────────────────────────────────────────
interface MetricCardProps {
  label: string;
  value: string;
  icon: string;
  color: string;
  subtitle?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, icon, color, subtitle }) => (
  <View style={[styles.metricCard, { borderLeftColor: color }]}>
    <Ionicons name={icon as any} size={24} color={color} />
    <Text style={[styles.metricValue, { color }]}>{value}</Text>
    <Text style={styles.metricLabel}>{label}</Text>
    {subtitle && <Text style={styles.metricSubtitle}>{subtitle}</Text>}
  </View>
);

// ─── Componente: Badge de Alerta ──────────────────────────────────────────────
interface AlertBadgeProps {
  score: number;
}

const AlertBadge: React.FC<AlertBadgeProps> = ({ score }) => {
  const level = score >= 100 ? 'CRÍTICA' : score >= 80 ? 'ALTA' : score >= 60 ? 'MEDIA' : 'BAJA';
  const color = score >= 100 ? COLORS.danger : score >= 80 ? COLORS.warning : score >= 60 ? COLORS.elite : COLORS.success;
  return (
    <View style={[styles.badge, { backgroundColor: color + '33', borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{level}</Text>
    </View>
  );
};

// ─── Componente: Tarjeta de Detección ─────────────────────────────────────────
interface DetectionCardProps {
  detection: MethaneDetection;
  onPress: () => void;
}

const DetectionCard: React.FC<DetectionCardProps> = ({ detection, onPress }) => {
  const scoreColor =
    detection.elite_score >= 80 ? COLORS.danger :
    detection.elite_score >= 60 ? COLORS.warning :
    COLORS.success;

  return (
    <TouchableOpacity style={styles.detectionCard} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.detectionHeader}>
        <View>
          <Text style={styles.detectionName}>{detection.nombre}</Text>
          <Text style={styles.detectionOperator}>{detection.operador} · {detection.tipo}</Text>
        </View>
        <AlertBadge score={detection.elite_score} />
      </View>

      <View style={styles.detectionMetrics}>
        <View style={styles.detectionMetric}>
          <Text style={[styles.detectionMetricValue, { color: COLORS.primary }]}>
            {detection.ch4_ppb_total.toFixed(0)} ppb
          </Text>
          <Text style={styles.detectionMetricLabel}>CH4 Total</Text>
        </View>
        <View style={styles.detectionMetric}>
          <Text style={[styles.detectionMetricValue, { color: COLORS.warning }]}>
            +{detection.ch4_ppb_anomaly.toFixed(0)} ppb
          </Text>
          <Text style={styles.detectionMetricLabel}>Anomalía</Text>
        </View>
        <View style={styles.detectionMetric}>
          <Text style={[styles.detectionMetricValue, { color: scoreColor }]}>
            {detection.elite_score.toFixed(1)}
          </Text>
          <Text style={styles.detectionMetricLabel}>Elite Score</Text>
        </View>
        <View style={styles.detectionMetric}>
          <Text style={[styles.detectionMetricValue, { color: COLORS.danger }]}>
            ${detection.perdida_usd_dia.toFixed(2)}
          </Text>
          <Text style={styles.detectionMetricLabel}>USD/día</Text>
        </View>
      </View>

      {detection.sr_applied && (
        <View style={styles.srBadge}>
          <Ionicons name="telescope" size={12} color={COLORS.primary} />
          <Text style={styles.srBadgeText}>SR 10m aplicado</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// ─── Pantalla Principal ───────────────────────────────────────────────────────
export const DashboardScreen: React.FC = () => {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [detections, setDetections] = useState<MethaneDetection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [statusData, statsData, detectionsData] = await Promise.all([
        systemService.getStatus(),
        systemService.getStats(7),
        detectionsService.getLatest(10),
      ]);
      setStatus(statusData);
      setStats(statsData);
      setDetections(detectionsData);
    } catch (err: any) {
      setError(err.message || 'Error cargando datos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Auto-refresh cada 3 minutos
    const interval = setInterval(loadData, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleTriggerPipeline = async () => {
    Alert.alert(
      'Ejecutar Pipeline',
      '¿Deseas ejecutar el pipeline de detección ahora?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Ejecutar',
          style: 'default',
          onPress: async () => {
            try {
              await detectionsService.triggerPipeline();
              Alert.alert('Pipeline iniciado', 'El análisis se ejecutará en segundo plano.');
              setTimeout(loadData, 5000);
            } catch (e: any) {
              Alert.alert('Error', e.message || 'No se pudo iniciar el pipeline.');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando MetanoSRGAN Elite...</Text>
      </View>
    );
  }

  const eliteAlerts = detections.filter((d) => d.elite_score >= 80);
  const chartData = detections.slice(0, 7).reverse().map((d) => d.elite_score);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>MetanoSRGAN Elite</Text>
            <Text style={styles.headerSubtitle}>
              v3.6 · {status?.system_status || 'CARGANDO'} · Magdalena Medio
            </Text>
          </View>
          <TouchableOpacity style={styles.runButton} onPress={handleTriggerPipeline}>
            <Ionicons name="play-circle" size={32} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Error Banner */}
        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="warning" size={16} color={COLORS.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Métricas Principales */}
        <Text style={styles.sectionTitle}>Últimos 7 días</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.metricsScroll}>
          <MetricCard
            label="Detecciones"
            value={String(stats?.total_detections || 0)}
            icon="analytics"
            color={COLORS.primary}
          />
          <MetricCard
            label="Alertas Elite"
            value={String(stats?.elite_alerts || 0)}
            icon="warning"
            color={COLORS.danger}
          />
          <MetricCard
            label="Score Máx"
            value={`${(stats?.max_score || 0).toFixed(1)}`}
            icon="trophy"
            color={COLORS.elite}
            subtitle="/ 120 pts"
          />
          <MetricCard
            label="Pérdida Total"
            value={`$${(stats?.total_loss_usd || 0).toFixed(0)}`}
            icon="cash"
            color={COLORS.warning}
            subtitle="USD/día"
          />
          <MetricCard
            label="CO₂e"
            value={`${(stats?.total_co2e || 0).toFixed(0)}`}
            icon="leaf"
            color={COLORS.success}
            subtitle="Ton/año"
          />
        </ScrollView>

        {/* Gráfica de Elite Score */}
        {chartData.length > 1 && (
          <>
            <Text style={styles.sectionTitle}>Tendencia Elite Score</Text>
            <LineChart
              data={{
                labels: detections.slice(0, 7).reverse().map((d) =>
                  d.nombre.substring(0, 4)
                ),
                datasets: [
                  {
                    data: chartData,
                    color: () => COLORS.primary,
                    strokeWidth: 2,
                  },
                  {
                    data: Array(chartData.length).fill(80),
                    color: () => COLORS.danger + '88',
                    strokeWidth: 1,
                  },
                ],
              }}
              width={width - 32}
              height={180}
              chartConfig={{
                backgroundColor: COLORS.card,
                backgroundGradientFrom: COLORS.card,
                backgroundGradientTo: COLORS.card,
                decimalPlaces: 0,
                color: () => COLORS.primary,
                labelColor: () => COLORS.textSecondary,
                style: { borderRadius: 12 },
                propsForDots: { r: '4', strokeWidth: '2', stroke: COLORS.primary },
              }}
              bezier
              style={styles.chart}
            />
          </>
        )}

        {/* Alertas Elite Activas */}
        {eliteAlerts.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: COLORS.danger }]}>
              Alertas Elite Activas ({eliteAlerts.length})
            </Text>
            {eliteAlerts.map((det, idx) => (
              <DetectionCard
                key={idx}
                detection={det}
                onPress={() => {}}
              />
            ))}
          </>
        )}

        {/* Todas las Detecciones */}
        <Text style={styles.sectionTitle}>Detecciones Recientes</Text>
        {detections.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle" size={48} color={COLORS.success} />
            <Text style={styles.emptyStateText}>Sin anomalías detectadas</Text>
          </View>
        ) : (
          detections.map((det, idx) => (
            <DetectionCard
              key={idx}
              detection={det}
              onPress={() => {}}
            />
          ))
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Última actualización: {status?.last_execution
              ? new Date(status.last_execution).toLocaleString('es-CO')
              : 'N/A'}
          </Text>
          <Text style={styles.footerText}>
            Fuente: {status?.data_source || 'Sentinel-5P / Open-Meteo'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Estilos ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: COLORS.textSecondary, marginTop: 12, fontSize: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingTop: 8 },
  headerTitle: { color: COLORS.text, fontSize: 22, fontWeight: 'bold' },
  headerSubtitle: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  runButton: { padding: 4 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.danger + '22', margin: 16, padding: 12, borderRadius: 8, gap: 8 },
  errorText: { color: COLORS.danger, fontSize: 13, flex: 1 },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: '600', marginHorizontal: 16, marginTop: 20, marginBottom: 10 },
  metricsScroll: { paddingLeft: 16 },
  metricCard: { backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginRight: 12, minWidth: 110, borderLeftWidth: 3, alignItems: 'center' },
  metricValue: { fontSize: 22, fontWeight: 'bold', marginTop: 6 },
  metricLabel: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2, textAlign: 'center' },
  metricSubtitle: { color: COLORS.textSecondary, fontSize: 10, marginTop: 1 },
  chart: { marginHorizontal: 16, borderRadius: 12 },
  detectionCard: { backgroundColor: COLORS.card, borderRadius: 12, margin: 8, marginHorizontal: 16, padding: 14, borderWidth: 1, borderColor: COLORS.cardBorder },
  detectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  detectionName: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  detectionOperator: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  detectionMetrics: { flexDirection: 'row', justifyContent: 'space-between' },
  detectionMetric: { alignItems: 'center', flex: 1 },
  detectionMetricValue: { fontSize: 15, fontWeight: '700' },
  detectionMetricLabel: { color: COLORS.textSecondary, fontSize: 10, marginTop: 2 },
  srBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 4 },
  srBadgeText: { color: COLORS.primary, fontSize: 11 },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyStateText: { color: COLORS.textSecondary, fontSize: 16, marginTop: 12 },
  footer: { padding: 20, alignItems: 'center' },
  footerText: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },
});

export default DashboardScreen;
