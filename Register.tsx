/**
 * RegisterScreen.tsx — Keliri-II
 * Dark / Light theme via ThemeContext
 *
 * Install once:
 *   npx expo install expo-application
 *
 * SoW Fields:
 *   - Full Name       (required, alphabetic only)
 *   - Mobile Number   (required, 10-digit)
 *   - Address         (required, min 10 chars, multi-line)
 *   - Email ID        (optional, email format)
 *   - Device ID       (auto-captured, shown at bottom)
 */

import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Application from 'expo-application';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeContext } from './ThemeContext';
import API_BASE from './api';
import { KeyboardAwareWrapper } from './KeyboardAwareWrapper';


// ─────────────────────────────────────────────────────────────────────────────
// Theme palette — mirrors ProfileScreen / HomeScreen pattern exactly
// ─────────────────────────────────────────────────────────────────────────────
const LIGHT = {
  // Header
  headerBg: '#FF6B00',
  headerBgSafe: '#FF6B00',
  statusBar: '#FF6B00',
  // Card
  cardBg: '#FFFFFF',
  screenTitle: '#1A1A2E',
  // Input box
  inputBg: '#F8FAFC',
  inputBorder: 'rgba(200,210,240,0.6)',
  inputBorderFocus: '#FF6B00',
  inputText: '#1A1A2E',
  labelColor: '#9CA3AF',
  labelFocused: '#FF6B00',
  // Misc
  loginText: '#9CA3AF',
  loginLink: '#FF6B00',
  deviceIdBg: '#FFFFFF',
  deviceIdBorder: '#D1D5DB',
  deviceIdText: '#6B7280',
  btnBg: '#FF6B00',
  btnBgLoading: '#FF3B30',
  countryCodeBg: '#101524',
};

const DARK = {
  // Header
  headerBg: '#101524',
  headerBgSafe: '#101524',
  statusBar: '#101524',
  // Card
  cardBg: '#05070d',
  screenTitle: '#FFFFFF',
  // Input box
  inputBg: '#1A1F30',
  inputBorder: '#2A3050',
  inputBorderFocus: '#FF6B00',
  inputText: '#EAEAEA',
  labelColor: '#8A93B0',
  labelFocused: '#FF6B00',
  // Misc
  loginText: '#8A93B0',
  loginLink: '#FF6B00',
  deviceIdBg: '#1C2032',
  deviceIdBorder: '#2A3050',
  deviceIdText: '#8A93B0',
  btnBg: '#FF6B00',
  btnBgLoading: '#FF3B30',
  countryCodeBg: '#101524',
};

// ─────────────────────────────────────────────────────────────────────────────
// Keliri Logo (pure RN — no image asset needed)
// ─────────────────────────────────────────────────────────────────────────────
function KeliriLogo() {
  const { darkMode } = useContext(ThemeContext);
  return (
    <View style={logoStyles.wrapper}>
      <Image
        source={darkMode ? require('./logo__2_-removebg-preview.png') : require('./logo.jpg')}
        style={logoStyles.logoImage}
        resizeMode="contain"
      />
    </View>
  );
}

const logoStyles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoImage: {
    width: 68,
    height: 68,
    borderRadius: 16,
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Validation helpers
// ─────────────────────────────────────────────────────────────────────────────
const isAlphaOnly = (v: string) => /^[a-zA-Z\s]+$/.test(v);
const is10Digits = (v: string) => /^\d{10}$/.test(v);
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// ─────────────────────────────────────────────────────────────────────────────
// Floating Label Input — now theme-aware
// ─────────────────────────────────────────────────────────────────────────────
function Field({
  label, value, onChangeText, keyboardType = 'default',
  multiline = false, suffix, error, optional = false,
  autoCapitalize = 'sentences', theme,
}: {
  label: string; value: string; onChangeText: (t: string) => void;
  keyboardType?: any; multiline?: boolean; suffix?: React.ReactNode;
  error?: string; optional?: boolean; autoCapitalize?: any;
  theme: typeof LIGHT;
}) {
  const [focused, setFocused] = useState(false);
  const hasValue = value.length > 0;

  return (
    <View style={fieldStyles.wrapper}>
      <View style={[
        fieldStyles.box,
        { backgroundColor: theme.inputBg, borderColor: theme.inputBorder },
        focused && { borderColor: theme.inputBorderFocus, elevation: 4, shadowOpacity: 0.15 },
        !!error && fieldStyles.boxError,
      ]}>
        {/* Floating label */}
        <Text style={[
          fieldStyles.label,
          { color: theme.labelColor },
          (focused || hasValue) && { color: theme.labelFocused, top: 6, fontSize: 11, fontWeight: '700' },
        ]}>
          {label}{optional ? ' (optional)' : ''}
        </Text>

        <View style={fieldStyles.row}>
          <TextInput
            style={[
              fieldStyles.input,
              { color: theme.inputText },
              multiline && fieldStyles.inputMulti,
            ]}
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            multiline={multiline}
            numberOfLines={multiline ? 3 : 1}
            textAlignVertical={multiline ? 'top' : 'center'}
            placeholderTextColor="transparent"
            placeholder=" "
          />
          {suffix && <View style={fieldStyles.suffix}>{suffix}</View>}
        </View>
      </View>
      {!!error && <Text style={fieldStyles.error}>{error}</Text>}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  box: {
    borderRadius: 14, paddingHorizontal: 16,
    paddingTop: 20, paddingBottom: 10,
    borderWidth: 1.5,
    elevation: 2, shadowColor: '#6BA0F5',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6,
  },
  boxError: { borderColor: '#EF4444' },
  label: {
    position: 'absolute', left: 16, top: 16,
    fontSize: 15, fontWeight: '500',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, fontSize: 15, fontWeight: '500', paddingVertical: 0 },
  inputMulti: { height: 64, paddingTop: 2 },
  suffix: { marginLeft: 8 },
  error: { fontSize: 12, color: '#EF4444', fontWeight: '600', marginTop: 4, marginLeft: 4 },
});

// ─────────────────────────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────────────────────────
export default function RegisterScreen({ navigation }: any) {
  const { darkMode } = useContext(ThemeContext);
  const theme = darkMode ? DARK : LIGHT;
  const insets = useSafeAreaInsets();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [loading, setLoading] = useState(false);

  const [nameErr, setNameErr] = useState('');
  const [mobileErr, setMobileErr] = useState('');
  const [addressErr, setAddrErr] = useState('');
  const [emailErr, setEmailErr] = useState('');

  // Auto-capture Device ID
  useEffect(() => {
    const fetchDeviceId = async () => {
      try {
        let id = 'UNKNOWN';
        if (Platform.OS === 'android') {
          // FIX: Added () to call the function and used await
          id = await Application.getAndroidId();
        } else if (Platform.OS === 'ios') {
          id = await Application.getIosIdForVendorAsync() || 'IOS_ID_MISSING';
        }
        setDeviceId(id);
        // Save it immediately so Login and Profile can use it later
        await AsyncStorage.setItem('userDeviceId', id);
      } catch (e) {
        console.log('Error getting device ID:', e);
        setDeviceId('ERROR_FETCHING');
      }
    };

    fetchDeviceId();
  }, []);

  // ── Validation ──────────────────────────────────────────────────────────
  const validate = (): boolean => {
    let valid = true;

    if (!fullName.trim()) {
      setNameErr('Full name is required'); valid = false;
    } else if (!isAlphaOnly(fullName.trim())) {
      setNameErr('Only alphabetic characters allowed'); valid = false;
    } else { setNameErr(''); }

    if (!mobile.trim()) {
      setMobileErr('Mobile number is required'); valid = false;
    } else if (!is10Digits(mobile.trim())) {
      setMobileErr('Enter a valid 10-digit mobile number'); valid = false;
    } else { setMobileErr(''); }

    if (!address.trim()) {
      setAddrErr('Address is required'); valid = false;
    } else if (address.trim().length < 10) {
      setAddrErr('Address must be at least 10 characters'); valid = false;
    } else { setAddrErr(''); }

    if (email.trim() && !isValidEmail(email.trim())) {
      setEmailErr('Enter a valid email address'); valid = false;
    } else { setEmailErr(''); }

    return valid;
  };

  const onRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      // Simulate an API delay
      await new Promise(resolve => setTimeout(resolve, 800));

      // Success path...
      await AsyncStorage.setItem('userMobile', mobile.trim());
      await AsyncStorage.setItem('userName', fullName.trim());
      navigation?.navigate('Login', { mobile: mobile.trim() });

    } catch (err) {
      Alert.alert('Registration Failed', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBgSafe }]} edges={['top']}>
      <StatusBar backgroundColor={theme.statusBar} barStyle="light-content" />

      <KeyboardAwareWrapper contentContainerStyle={styles.scroll}>
        {/* ── Header — always blue gradient, same layout ── */}
        <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: theme.headerBg }]}>
          <View style={styles.decorCircle1} />
          <View style={styles.decorCircle2} />
          <KeliriLogo />
          <Text style={styles.appName}>Keliri</Text>
          <Text style={styles.tagline}>Create & Publish Ads</Text>
        </View>

        {/* ── Card — themed background ── */}
        <View style={[styles.card, { backgroundColor: theme.cardBg }]}>
          <Text style={[styles.screenTitle, { color: theme.screenTitle }]}>Registration Screen</Text>

          {/* Full Name */}
          <Field
            label="Full Name"
            value={fullName}
            onChangeText={(t) => { setFullName(t); if (nameErr) setNameErr(''); }}
            error={nameErr}
            theme={theme}
            suffix={
              fullName.length > 0 && isAlphaOnly(fullName)
                ? <View style={styles.validCircle} />
                : fullName.length > 0
                  ? <View style={[styles.validCircle, styles.invalidCircle]} />
                  : <View style={styles.emptyCircle} />
            }
          />

          {/* Mobile Number */}
          <Field
            label="Mobile Number"
            value={mobile}
            onChangeText={(t) => { setMobile(t.replace(/\D/g, '').slice(0, 10)); if (mobileErr) setMobileErr(''); }}
            keyboardType="number-pad"
            error={mobileErr}
            autoCapitalize="none"
            theme={theme}
            suffix={
              <View style={[styles.countryCode, { backgroundColor: theme.countryCodeBg }]}>
                <Text style={styles.countryCodeText}>+91</Text>
              </View>
            }
          />

          {/* Address */}
          <Field
            label="Address"
            value={address}
            onChangeText={(t) => { setAddress(t); if (addressErr) setAddrErr(''); }}
            multiline
            error={addressErr}
            theme={theme}
          />

          {/* Email (optional) */}
          <Field
            label="Email ID"
            value={email}
            onChangeText={(t) => { setEmail(t); if (emailErr) setEmailErr(''); }}
            keyboardType="email-address"
            autoCapitalize="none"
            optional
            error={emailErr}
            theme={theme}
          />

          {/* Already have account */}
          <View style={styles.loginRow}>
            <Text style={[styles.loginText, { color: theme.loginText }]}>Already have account? </Text>
            <TouchableOpacity onPress={() => navigation?.navigate('Login')} activeOpacity={0.7}>
              <Text style={[styles.loginLink, { color: theme.loginLink }]}>Login</Text>
            </TouchableOpacity>
          </View>

          {/* Register Button */}
          <TouchableOpacity
            style={[
              styles.registerBtn,
              { backgroundColor: loading ? theme.btnBgLoading : theme.btnBg },
            ]}
            onPress={onRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator size="small" color="#FFFFFF" />
              : <Text style={styles.registerBtnText}>REGISTER NOW</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAwareWrapper>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles — all hardcoded colors moved to theme; structure identical to original
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flexGrow: 1 },

  // Header
  header: {
    alignItems: 'center',
    paddingTop: 48, paddingBottom: 36, paddingHorizontal: 24,
    position: 'relative', overflow: 'hidden',
  },
  decorCircle1: {
    position: 'absolute', top: -40, right: -40,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  decorCircle2: {
    position: 'absolute', top: 20, right: 20,
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  appName: { fontSize: 32, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 },
  tagline: { fontSize: 14, color: 'rgba(255,255,255,0.85)', fontWeight: '500', marginTop: 4 },

  // Card
  card: {
    flex: 1,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: 24, paddingTop: 28, paddingBottom: 36,
    marginTop: -8,
  },
  screenTitle: { fontSize: 22, fontWeight: '800', marginBottom: 22 },

  // Input indicators
  validCircle: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#22C55E', borderWidth: 2, borderColor: '#16A34A' },
  invalidCircle: { backgroundColor: '#EF4444', borderColor: '#DC2626' },
  emptyCircle: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#D1D5DB' },

  // Country code badge
  countryCode: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  countryCodeText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  // Login row
  loginRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 4 },
  loginText: { fontSize: 13, fontWeight: '500' },
  loginLink: { fontSize: 13, fontWeight: '700' },

  // Register button
  registerBtn: {
    borderRadius: 30, height: 56,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 20,
    elevation: 6, shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12,
  },
  registerBtnText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', letterSpacing: 2 },

  // Device ID
  deviceIdBadge: {
    alignSelf: 'center',
    borderRadius: 20, borderWidth: 1.5,
    paddingHorizontal: 16, paddingVertical: 6,
    maxWidth: '80%',
  },
  deviceIdText: { fontSize: 12, fontWeight: '600' },
});