/**
 * LoginScreen.tsx — Updated with Theme Support & Gap Fix
 */

import React, { useState, useRef, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Animated,
  ImageBackground,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeContext } from './ThemeContext'; // Ensure this matches your file structure
import API_BASE, { loginUser, verifyOtp, resendOtp } from './api';
import { KeyboardAwareWrapper } from './KeyboardAwareWrapper';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Helpers
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// OTP Box Component
function OtpBox({ value, focused, colors }: { value: string; focused: boolean; colors: any }) {
  return (
    <View style={[
      otpStyles.box,
      { backgroundColor: colors.background, borderColor: colors.border },
      focused && { borderColor: colors.primary, backgroundColor: colors.primary + '10' },
      value !== ' ' && { borderColor: colors.primary, backgroundColor: colors.primary + '10' }
    ]}>
      <Text style={[otpStyles.digit, { color: colors.text }]}>{value === ' ' ? '' : value}</Text>
    </View>
  );
}

const otpStyles = StyleSheet.create({
  box: { width: 44, height: 52, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 20, fontWeight: '800' },
});

export default function LoginScreen({ navigation, onLoginSuccess }: any) {
  const { darkMode, colors } = useContext(ThemeContext); // Consume Theme
  const [mobile, setMobile] = useState('');
  const [mobileErr, setMobileErr] = useState('');
  const [otp, setOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpVisible, setOtpVisible] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpErr, setOtpErr] = useState('');
  const [timer, setTimer] = useState(0);
  const [autoFilling, setAutoFilling] = useState(false);
  const [hash, setHash] = useState('');

  const otpRef = useRef<TextInput>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const autoFillAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const showOtpSection = (show: boolean) => {
    Animated.spring(slideAnim, { toValue: show ? 1 : 0, useNativeDriver: true, tension: 60, friction: 8 }).start();
  };

  const triggerAutoFill = (generatedOtp: string) => {
    setAutoFilling(true);
    Animated.loop(
      Animated.sequence([
        Animated.timing(autoFillAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(autoFillAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
      { iterations: 3 }
    ).start();

    generatedOtp.split('').forEach((digit, index) => {
      setTimeout(() => {
        setOtpInput(prev => prev + digit);
        if (index === generatedOtp.length - 1) setAutoFilling(false);
      }, 1500 + index * 120);
    });
  };

  const onGetOtp = async () => {
    if (!mobile.trim() || mobile.length !== 10) {
      setMobileErr('Enter a valid 10-digit mobile number');
      return;
    }
    setMobileErr('');
    setLoading(true);

    try {
      const { response, data } = await loginUser('+91', mobile.trim());

      if (data.success) {
        setHash(data.data.hash);
        setOtp(data.data.otp); // Still keeping for auto-fill trace
        setOtpInput('');
        setOtpVisible(true);
        setTimer(60);
        showOtpSection(true);

        // Alert.alert('🔐 OTP Sent', `Your OTP is: ${data.data.otp}`);
        triggerAutoFill(data.data.otp);
      } else {
        Alert.alert('Error', data.message || 'Failed to send OTP');
      }
    } catch (err) {
      Alert.alert('Error', 'Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0 || !hash) return;
    setLoading(true);
    try {
      const { response, data } = await resendOtp(hash);
      if (data.success) {
        setHash(data.data.hash);
        setOtp(data.data.otp);
        setTimer(60);
        triggerAutoFill(data.data.otp);
        Alert.alert('OTP Resent', 'A new OTP has been sent to your mobile.');
      } else {
        Alert.alert('Error', data.message || 'Failed to resend OTP');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to resend OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const onVerify = async () => {
    if (otpInput.length !== 4) {
      setOtpErr('Enter the 4-digit OTP');
      return;
    }
    setLoading(true);

    try {
      const { response, data } = await verifyOtp(hash, otpInput);

      if (data.success) {
        const { token, user } = data.data;

        await AsyncStorage.setItem('session_token', token);
        await AsyncStorage.setItem('userMobile', mobile.trim());
        await AsyncStorage.setItem('userData', JSON.stringify(user));
        await AsyncStorage.setItem('userName', user.fullName || 'User');

        if (onLoginSuccess) {
          onLoginSuccess();
        }
      } else {
        setOtpErr(data.message || 'Incorrect OTP');
      }
    } catch (err) {
      Alert.alert('Error', 'Verification failed. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const otpDigits = otpInput.padEnd(4, ' ').split('');

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      <KeyboardAwareWrapper contentContainerStyle={styles.scroll}>

        {/* IMAGE HEADER - FIXED GAPS */}
        <ImageBackground
          source={require('./Login_Banner.png')}
          style={[styles.imageHeader, { backgroundColor: darkMode ? colors.background : '#FF6B00' }]}
          imageStyle={{ width: '100%', resizeMode: 'cover' }} // Corrects the side gaps
        >
          <View style={styles.overlay}>
            <Text style={styles.appName}>KELIRI</Text>
            <Text style={styles.headerTitle}>Welcome Back 👋</Text>
            <Text style={styles.headerSub}>Login to continue</Text>
          </View>
        </ImageBackground>

        {/* CARD SECTION */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.fieldLabel, { color: colors.text }]}>Mobile Number</Text>
          <View style={[styles.inputWrapper, { backgroundColor: colors.background, borderColor: colors.border }, mobileErr ? styles.inputError : null]}>
            <Text style={[styles.flag, { color: colors.text }]}>🇮🇳 +91</Text>
            <View style={styles.dividerV} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Enter 10-digit number"
              placeholderTextColor={colors.subtext}
              value={mobile}
              onChangeText={t => setMobile(t.replace(/\D/g, '').slice(0, 10))}
              keyboardType="number-pad"
              editable={!otpVisible}
            />
          </View>
          {!!mobileErr && <Text style={styles.errText}>{mobileErr}</Text>}

          {!otpVisible ? (
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={onGetOtp}>
              <Text style={styles.primaryBtnText}>GET OTP</Text>
            </TouchableOpacity>
          ) : (
            <Animated.View style={{ opacity: slideAnim, transform: [{ translateY: slideAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
              <View style={styles.otpHeaderRow}>
                <Text style={[styles.otpLabel, { color: colors.text }]}>Enter OTP</Text>
                {autoFilling && (
                  <View style={[styles.autoFillBadge, { backgroundColor: colors.primary + '15', borderColor: colors.primary }]}>
                    <Text style={[styles.autoFillText, { color: colors.primary }]}>✨ Auto-filling…</Text>
                  </View>
                )}
              </View>

              <TextInput
                ref={otpRef}
                style={styles.hiddenInput}
                value={otpInput}
                onChangeText={t => !autoFilling && setOtpInput(t.replace(/\D/g, '').slice(0, 4))}
                keyboardType="number-pad"
                maxLength={4}
              />

              <TouchableOpacity onPress={() => !autoFilling && otpRef.current?.focus()} activeOpacity={1}>
                <View style={styles.otpBoxRow}>
                  {otpDigits.map((d, i) => (
                    <OtpBox key={i} value={d} focused={!autoFilling && otpInput.length === i} colors={colors} />
                  ))}
                </View>
              </TouchableOpacity>

              <View style={styles.resendRow}>
                <Text style={[styles.resendText, { color: colors.subtext }]}>
                  {timer > 0 ? `Resend in ${timer}s` : "Didn't receive code?"}
                </Text>
                <TouchableOpacity onPress={handleResend} disabled={timer > 0 || loading}>
                  <Text style={[styles.resendLink, { color: timer > 0 || loading ? colors.border : colors.primary }]}>
                    Resend OTP
                  </Text>
                </TouchableOpacity>
              </View>

              {!!otpErr && <Text style={[styles.errText, { textAlign: 'center', marginBottom: 10 }]}>{otpErr}</Text>}

              <View style={styles.rememberRow}>
                <Text style={[styles.rememberLabel, { color: colors.subtext }]}>Remember Me</Text>
                <Switch value={rememberMe} onValueChange={setRememberMe} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={rememberMe ? colors.primary : '#FFF'} />
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary }, (loading || autoFilling) && { opacity: 0.6 }]}
                onPress={onVerify}
                disabled={loading || autoFilling}
              >
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>VERIFY & LOGIN</Text>}
              </TouchableOpacity>
            </Animated.View>
          )}
        </View>
      </KeyboardAwareWrapper>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flexGrow: 1 },
  imageHeader: { width: '100%', height: 450, justifyContent: 'flex-end' },
  overlay: { width: '100%', height: '100%', backgroundColor: 'rgba(10, 30, 100, 0.15)', justifyContent: 'flex-end', paddingBottom: 50, paddingHorizontal: 28 },
  appName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#E6F0FF',
    letterSpacing: 6,
    marginBottom: 6,
    textShadowColor: 'rgba(10, 10, 10, 0.9)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(35, 35, 35, 0.9)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  headerSub: {
    fontSize: 15,
    color: '#D6E4FF',
    marginTop: 4,
    fontWeight: '500',
    textShadowColor: 'rgba(35, 35, 35, 0.7)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  card: { flex: 1, marginTop: -32, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 26, elevation: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, height: 56, paddingHorizontal: 14 },
  inputError: { borderColor: '#FF4D4F' },
  input: { flex: 1, fontSize: 16 },
  dividerV: { width: 1, height: 20, backgroundColor: '#DDD', marginHorizontal: 10 },
  flag: { fontSize: 14, fontWeight: '600' },
  otpHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 },
  otpLabel: { fontSize: 15, fontWeight: '700' },
  autoFillBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
  autoFillText: { fontSize: 11, fontWeight: '700' },
  hiddenInput: { position: 'absolute', opacity: 0, width: 0, height: 0 },
  otpBoxRow: { flexDirection: 'row', justifyContent: 'space-between' },
  rememberRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16 },
  rememberLabel: { fontSize: 14 },
  primaryBtn: { borderRadius: 14, height: 56, alignItems: 'center', justifyContent: 'center', marginTop: 6, elevation: 6 },
  primaryBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  errText: { color: '#FF4D4F', fontSize: 12, marginTop: 6 },
  resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16, gap: 8 },
  resendText: { fontSize: 13, fontWeight: '500' },
  resendLink: { fontSize: 13, fontWeight: '700' },
});