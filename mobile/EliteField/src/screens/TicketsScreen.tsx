/**
 * screens/TicketsScreen.tsx — EliteField App
 * Gestión de tickets de intervención para operadores de campo.
 * Permite ver, actualizar estado y enviar reportes de campo con GPS y fotos.
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { ticketsService } from '../services/api';
import { InterventionTicket, TicketStatus } from '../types';

// ─── Colores ──────────────────────────────────────────────────────────────────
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

const STATUS_COLORS: Record<TicketStatus, string> = {
  PENDIENTE: COLORS.warning,
  EN_CAMPO: COLORS.primary,
  CERRADO: COLORS.success,
  CANCELADO: COLORS.textSecondary,
};

const STATUS_ICONS: Record<TicketStatus, string> = {
  PENDIENTE: 'time',
  EN_CAMPO: 'walk',
  CERRADO: 'checkmark-circle',
  CANCELADO: 'close-circle',
};

// ─── Componente: Tarjeta de Ticket ────────────────────────────────────────────
interface TicketCardProps {
  ticket: InterventionTicket;
  onUpdateStatus: (ticket: InterventionTicket) => void;
  onNavigate: (ticket: InterventionTicket) => void;
}

const TicketCard: React.FC<TicketCardProps> = ({ ticket, onUpdateStatus, onNavigate }) => {
  const statusColor = STATUS_COLORS[ticket.estado] || COLORS.textSecondary;
  const statusIcon = STATUS_ICONS[ticket.estado] || 'help-circle';
  const priorityColor =
    ticket.prioridad === 'CRITICA' ? COLORS.danger :
    ticket.prioridad === 'ALTA' ? COLORS.warning :
    ticket.prioridad === 'MEDIA' ? COLORS.elite :
    COLORS.success;

  return (
    <View style={styles.ticketCard}>
      {/* Header */}
      <View style={styles.ticketHeader}>
        <View style={styles.ticketTitleRow}>
          <Text style={styles.ticketName}>{ticket.nombre_activo}</Text>
          <View style={[styles.priorityBadge, { backgroundColor: priorityColor + '33', borderColor: priorityColor }]}>
            <Text style={[styles.priorityText, { color: priorityColor }]}>{ticket.prioridad}</Text>
          </View>
        </View>
        <Text style={styles.ticketOperator}>{ticket.operador} · {ticket.tipo_activo}</Text>
      </View>

      {/* Métricas */}
      <View style={styles.ticketMetrics}>
        <View style={styles.ticketMetric}>
          <Text style={[styles.ticketMetricValue, { color: COLORS.elite }]}>
            {ticket.elite_score.toFixed(1)}
          </Text>
          <Text style={styles.ticketMetricLabel}>Elite Score</Text>
        </View>
        <View style={styles.ticketMetric}>
          <Text style={[styles.ticketMetricValue, { color: COLORS.primary }]}>
            {ticket.ch4_ppb.toFixed(0)} ppb
          </Text>
          <Text style={styles.ticketMetricLabel}>CH4</Text>
        </View>
        <View style={styles.ticketMetric}>
          <Text style={[styles.ticketMetricValue, { color: COLORS.danger }]}>
            ${ticket.perdida_usd_dia.toFixed(2)}
          </Text>
          <Text style={styles.ticketMetricLabel}>USD/día</Text>
        </View>
      </View>

      {/* Acciones recomendadas */}
      {ticket.acciones_recomendadas?.length > 0 && (
        <View style={styles.actionsContainer}>
          <Text style={styles.actionsTitle}>Acciones recomendadas:</Text>
          {ticket.acciones_recomendadas.slice(0, 2).map((accion, idx) => (
            <Text key={idx} style={styles.actionItem}>• {accion}</Text>
          ))}
        </View>
      )}

      {/* Footer con estado y botones */}
      <View style={styles.ticketFooter}>
        <View style={[styles.statusBadge, { borderColor: statusColor }]}>
          <Ionicons name={statusIcon as any} size={14} color={statusColor} />
          <Text style={[styles.statusText, { color: statusColor }]}>{ticket.estado}</Text>
        </View>

        <View style={styles.ticketActions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: COLORS.primary + '22' }]}
            onPress={() => onNavigate(ticket)}
          >
            <Ionicons name="navigate" size={16} color={COLORS.primary} />
            <Text style={[styles.actionButtonText, { color: COLORS.primary }]}>Navegar</Text>
          </TouchableOpacity>

          {ticket.estado !== 'CERRADO' && ticket.estado !== 'CANCELADO' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: COLORS.success + '22' }]}
              onPress={() => onUpdateStatus(ticket)}
            >
              <Ionicons name="create" size={16} color={COLORS.success} />
              <Text style={[styles.actionButtonText, { color: COLORS.success }]}>Actualizar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Text style={styles.ticketDate}>
        Creado: {new Date(ticket.fecha_creacion).toLocaleString('es-CO')}
      </Text>
    </View>
  );
};

// ─── Modal de Actualización de Estado ────────────────────────────────────────
interface UpdateModalProps {
  visible: boolean;
  ticket: InterventionTicket | null;
  onClose: () => void;
  onUpdate: (status: TicketStatus, notes: string) => void;
}

const UpdateModal: React.FC<UpdateModalProps> = ({ visible, ticket, onClose, onUpdate }) => {
  const [selectedStatus, setSelectedStatus] = useState<TicketStatus>('EN_CAMPO');
  const [notes, setNotes] = useState('');
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);

  const getLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Se necesita acceso a la ubicación.');
      return;
    }
    const loc = await Location.getCurrentPositionAsync({});
    setLocation({ lat: loc.coords.latitude, lon: loc.coords.longitude });
    Alert.alert('GPS', `Ubicación capturada: ${loc.coords.latitude.toFixed(4)}, ${loc.coords.longitude.toFixed(4)}`);
  };

  const statuses: TicketStatus[] = ['EN_CAMPO', 'CERRADO', 'CANCELADO'];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Actualizar Ticket</Text>
          {ticket && (
            <Text style={styles.modalSubtitle}>{ticket.nombre_activo}</Text>
          )}

          <Text style={styles.modalLabel}>Nuevo Estado:</Text>
          <View style={styles.statusOptions}>
            {statuses.map((s) => (
              <TouchableOpacity
                key={s}
                style={[
                  styles.statusOption,
                  selectedStatus === s && { backgroundColor: STATUS_COLORS[s] + '33', borderColor: STATUS_COLORS[s] },
                ]}
                onPress={() => setSelectedStatus(s)}
              >
                <Text style={[styles.statusOptionText, selectedStatus === s && { color: STATUS_COLORS[s] }]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.modalLabel}>Notas de campo:</Text>
          <TextInput
            style={styles.notesInput}
            value={notes}
            onChangeText={setNotes}
            placeholder="Describe lo observado en campo..."
            placeholderTextColor={COLORS.textSecondary}
            multiline
            numberOfLines={4}
          />

          <TouchableOpacity style={styles.gpsButton} onPress={getLocation}>
            <Ionicons name="location" size={16} color={COLORS.primary} />
            <Text style={styles.gpsButtonText}>
              {location ? `GPS: ${location.lat.toFixed(4)}, ${location.lon.toFixed(4)}` : 'Capturar GPS'}
            </Text>
          </TouchableOpacity>

          <View style={styles.modalButtons}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmButton}
              onPress={() => onUpdate(selectedStatus, notes)}
            >
              <Text style={styles.confirmButtonText}>Actualizar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ─── Pantalla de Tickets ──────────────────────────────────────────────────────
export const TicketsScreen: React.FC = () => {
  const [tickets, setTickets] = useState<InterventionTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [updateModal, setUpdateModal] = useState<{ visible: boolean; ticket: InterventionTicket | null }>({
    visible: false,
    ticket: null,
  });

  const loadTickets = useCallback(async () => {
    try {
      const data = await ticketsService.getAll(filter !== 'all' ? filter : undefined);
      setTickets(data);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudieron cargar los tickets.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleUpdateStatus = async (status: TicketStatus, notes: string) => {
    if (!updateModal.ticket) return;
    try {
      await ticketsService.updateStatus(updateModal.ticket.id, status, notes);
      setUpdateModal({ visible: false, ticket: null });
      Alert.alert('Actualizado', `Ticket actualizado a: ${status}`);
      loadTickets();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudo actualizar el ticket.');
    }
  };

  const handleNavigate = (ticket: InterventionTicket) => {
    Alert.alert(
      'Navegar al activo',
      `${ticket.nombre_activo}\n${ticket.lat.toFixed(4)}°N, ${ticket.lon.toFixed(4)}°W`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Abrir en Mapas', onPress: () => {} },
      ]
    );
  };

  const filters = ['all', 'PENDIENTE', 'EN_CAMPO', 'CERRADO'];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Filtros */}
      <View style={styles.filterRow}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterButton, filter === f && styles.filterButtonActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'all' ? 'Todos' : f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={tickets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TicketCard
            ticket={item}
            onUpdateStatus={(t) => setUpdateModal({ visible: true, ticket: t })}
            onNavigate={handleNavigate}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadTickets(); }} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-done-circle" size={48} color={COLORS.success} />
            <Text style={styles.emptyStateText}>Sin tickets {filter !== 'all' ? filter.toLowerCase() : ''}</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 20 }}
      />

      <UpdateModal
        visible={updateModal.visible}
        ticket={updateModal.ticket}
        onClose={() => setUpdateModal({ visible: false, ticket: null })}
        onUpdate={handleUpdateStatus}
      />
    </SafeAreaView>
  );
};

// ─── Estilos ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  filterRow: { flexDirection: 'row', padding: 12, gap: 8 },
  filterButton: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: COLORS.cardBorder },
  filterButtonActive: { backgroundColor: COLORS.primary + '22', borderColor: COLORS.primary },
  filterText: { color: COLORS.textSecondary, fontSize: 13 },
  filterTextActive: { color: COLORS.primary, fontWeight: '600' },
  ticketCard: { backgroundColor: COLORS.card, borderRadius: 12, margin: 8, marginHorizontal: 16, padding: 14, borderWidth: 1, borderColor: COLORS.cardBorder },
  ticketHeader: { marginBottom: 10 },
  ticketTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketName: { color: COLORS.text, fontSize: 16, fontWeight: '600', flex: 1 },
  ticketOperator: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  priorityBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  priorityText: { fontSize: 11, fontWeight: '700' },
  ticketMetrics: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: 10 },
  ticketMetric: { alignItems: 'center' },
  ticketMetricValue: { fontSize: 16, fontWeight: '700' },
  ticketMetricLabel: { color: COLORS.textSecondary, fontSize: 10, marginTop: 2 },
  actionsContainer: { backgroundColor: COLORS.background, borderRadius: 8, padding: 10, marginVertical: 8 },
  actionsTitle: { color: COLORS.textSecondary, fontSize: 11, marginBottom: 4 },
  actionItem: { color: COLORS.text, fontSize: 12, marginTop: 2 },
  ticketFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  statusText: { fontSize: 12, fontWeight: '600' },
  ticketActions: { flexDirection: 'row', gap: 8 },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  actionButtonText: { fontSize: 12, fontWeight: '600' },
  ticketDate: { color: COLORS.textSecondary, fontSize: 10, marginTop: 8 },
  emptyState: { alignItems: 'center', padding: 60 },
  emptyStateText: { color: COLORS.textSecondary, fontSize: 16, marginTop: 12 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: COLORS.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: 'bold', marginBottom: 4 },
  modalSubtitle: { color: COLORS.textSecondary, fontSize: 14, marginBottom: 16 },
  modalLabel: { color: COLORS.textSecondary, fontSize: 13, marginBottom: 8, marginTop: 12 },
  statusOptions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  statusOption: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: COLORS.cardBorder },
  statusOptionText: { color: COLORS.textSecondary, fontSize: 13 },
  notesInput: { backgroundColor: COLORS.background, color: COLORS.text, borderRadius: 8, padding: 12, fontSize: 14, minHeight: 80, textAlignVertical: 'top', borderWidth: 1, borderColor: COLORS.cardBorder },
  gpsButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.primary + '22', padding: 12, borderRadius: 8, marginTop: 12 },
  gpsButtonText: { color: COLORS.primary, fontSize: 13 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelButton: { flex: 1, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: COLORS.cardBorder, alignItems: 'center' },
  cancelButtonText: { color: COLORS.textSecondary, fontSize: 15 },
  confirmButton: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: COLORS.success, alignItems: 'center' },
  confirmButtonText: { color: COLORS.background, fontSize: 15, fontWeight: '700' },
});

export default TicketsScreen;
