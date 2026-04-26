/**
 * App.tsx — EliteField App
 * Punto de entrada principal de la app móvil MetanoSRGAN Elite v3.6
 * Navegación: Login → Dashboard / Tickets / Mapa / Alertas / Perfil
 */

import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

import { LoginScreen } from './src/screens/LoginScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { TicketsScreen } from './src/screens/TicketsScreen';
import { authService } from './src/services/api';

// ─── Configuración de Notificaciones Push ────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// ─── Navegadores ──────────────────────────────────────────────────────────────
const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const COLORS = {
  background: '#0A0E1A',
  card: '#141829',
  primary: '#00D4FF',
  danger: '#FF3B3B',
  text: '#FFFFFF',
  textSecondary: '#8B9CC8',
};

// ─── Pantalla de Mapa (placeholder) ──────────────────────────────────────────
const MapScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
      <Ionicons name="map" size={48} color={COLORS.primary} />
      <Text style={{ color: COLORS.text, fontSize: 18, marginTop: 12 }}>Mapa de Detecciones</Text>
      <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 6 }}>
        Magdalena Medio — 10 activos monitoreados
      </Text>
    </View>
  );
};

// ─── Pantalla de Alertas (placeholder) ───────────────────────────────────────
const AlertsScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
      <Ionicons name="notifications" size={48} color={COLORS.danger} />
      <Text style={{ color: COLORS.text, fontSize: 18, marginTop: 12 }}>Alertas Elite</Text>
      <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 6 }}>
        Notificaciones cuando Elite Score ≥ 80
      </Text>
    </View>
  );
};

// ─── Pantalla de Perfil (placeholder) ────────────────────────────────────────
const ProfileScreen = ({ onLogout }: { onLogout: () => void }) => {
  const { View, Text, TouchableOpacity } = require('react-native');
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <Ionicons name="person-circle" size={80} color={COLORS.primary} />
      <Text style={{ color: COLORS.text, fontSize: 22, marginTop: 16, fontWeight: 'bold' }}>
        Operador de Campo
      </Text>
      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginTop: 6 }}>
        MetanoSRGAN Elite v3.6
      </Text>
      <TouchableOpacity
        style={{ marginTop: 40, backgroundColor: COLORS.danger + '22', borderWidth: 1, borderColor: COLORS.danger, borderRadius: 12, paddingHorizontal: 32, paddingVertical: 14 }}
        onPress={onLogout}
      >
        <Text style={{ color: COLORS.danger, fontSize: 16, fontWeight: '600' }}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── Tabs Principales ─────────────────────────────────────────────────────────
const MainTabs = ({ onLogout }: { onLogout: () => void }) => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        const icons: Record<string, string> = {
          Dashboard: focused ? 'analytics' : 'analytics-outline',
          Mapa: focused ? 'map' : 'map-outline',
          Tickets: focused ? 'clipboard' : 'clipboard-outline',
          Alertas: focused ? 'notifications' : 'notifications-outline',
          Perfil: focused ? 'person' : 'person-outline',
        };
        return <Ionicons name={(icons[route.name] || 'help') as any} size={size} color={color} />;
      },
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      tabBarStyle: {
        backgroundColor: COLORS.card,
        borderTopColor: '#1E2640',
        paddingBottom: 4,
      },
      headerStyle: { backgroundColor: COLORS.card },
      headerTintColor: COLORS.text,
      headerTitleStyle: { fontWeight: 'bold' },
    })}
  >
    <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Dashboard' }} />
    <Tab.Screen name="Mapa" component={MapScreen} options={{ title: 'Mapa' }} />
    <Tab.Screen name="Tickets" component={TicketsScreen} options={{ title: 'Tickets' }} />
    <Tab.Screen name="Alertas" component={AlertsScreen} options={{ title: 'Alertas' }} />
    <Tab.Screen
      name="Perfil"
      options={{ title: 'Perfil' }}
    >
      {() => <ProfileScreen onLogout={onLogout} />}
    </Tab.Screen>
  </Tab.Navigator>
);

// ─── App Principal ────────────────────────────────────────────────────────────
export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    // Verificar si hay sesión activa
    authService.isAuthenticated().then(setIsAuthenticated);

    // Solicitar permisos de notificaciones
    Notifications.requestPermissionsAsync();
  }, []);

  const handleLoginSuccess = () => setIsAuthenticated(true);
  const handleLogout = async () => {
    await authService.logout();
    setIsAuthenticated(false);
  };

  // Cargando estado de autenticación
  if (isAuthenticated === null) {
    const { View, ActivityIndicator } = require('react-native');
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <StatusBar style="light" backgroundColor={COLORS.background} />
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {!isAuthenticated ? (
              <Stack.Screen name="Login">
                {() => <LoginScreen onLoginSuccess={handleLoginSuccess} />}
              </Stack.Screen>
            ) : (
              <Stack.Screen name="Main">
                {() => <MainTabs onLogout={handleLogout} />}
              </Stack.Screen>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
