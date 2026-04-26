/**
 * screens/LoginScreen.tsx — EliteField App
 * Pantalla de autenticación JWT para operadores de campo.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../services/api';

const COLORS = {
  background: '#0A0E1A',
  card: '#141829',
  cardBorder: '#1E2640',
  primary: '#00D4FF',
  danger: '#FF3B3B',
  text: '#FFFFFF',
  textSecondary: '#8B9CC8',
};

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Por favor ingresa usuario y contraseña.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await authService.login(username.trim(), password);
      onLoginSuccess();
    } catch (err: any) {
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        'Error de autenticación';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        {/* Logo y título */}
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="analytics" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.appName}>EliteField</Text>
          <Text style={styles.appSubtitle}>MetanoSRGAN Elite v3.6</Text>
          <Text style={styles.appDescription}>
            Sistema de Detección de Metano{'\n'}Magdalena Medio, Colombia
          </Text>
        </View>

        {/* Formulario */}
        <View style={styles.form}>
          {error && (
            <View style={styles.errorContainer}>
              <Ionicons name="warning" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.inputContainer}>
            <Ionicons name="person" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="Usuario"
              placeholderTextColor={COLORS.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Contraseña"
              placeholderTextColor={COLORS.textSecondary}
              secureTextEntry={!showPassword}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
              <Ionicons
                name={showPassword ? 'eye-off' : 'eye'}
                size={20}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.loginButton, loading && styles.loginButtonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.background} />
            ) : (
              <>
                <Ionicons name="log-in" size={20} color={COLORS.background} />
                <Text style={styles.loginButtonText}>Ingresar</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Acceso restringido a personal autorizado
          </Text>
          <Text style={styles.footerText}>
            Ecopetrol / TGI — Magdalena Medio
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner: { flex: 1, justifyContent: 'center', padding: 24 },
  logoContainer: { alignItems: 'center', marginBottom: 40 },
  logoCircle: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: COLORS.card, borderWidth: 2,
    borderColor: COLORS.primary, justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
  },
  appName: { color: COLORS.text, fontSize: 32, fontWeight: 'bold', letterSpacing: 1 },
  appSubtitle: { color: COLORS.primary, fontSize: 14, marginTop: 4 },
  appDescription: { color: COLORS.textSecondary, fontSize: 13, marginTop: 8, textAlign: 'center', lineHeight: 20 },
  form: { gap: 14 },
  errorContainer: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.danger + '22', padding: 12, borderRadius: 8,
  },
  errorText: { color: COLORS.danger, fontSize: 13, flex: 1 },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.cardBorder, paddingHorizontal: 14,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: COLORS.text, fontSize: 16, paddingVertical: 14 },
  eyeButton: { padding: 4 },
  loginButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 16, gap: 8, marginTop: 8,
  },
  loginButtonDisabled: { opacity: 0.6 },
  loginButtonText: { color: COLORS.background, fontSize: 17, fontWeight: '700' },
  footer: { alignItems: 'center', marginTop: 40, gap: 4 },
  footerText: { color: COLORS.textSecondary, fontSize: 12 },
});

export default LoginScreen;
