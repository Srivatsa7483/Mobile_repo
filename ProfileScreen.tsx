import React, { useEffect, useState, useContext, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
  Switch,
  Animated,
  Dimensions,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'; // Professional Icons
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import { ThemeContext } from './ThemeContext';

const { width } = Dimensions.get('window');

const LIGHT = {
  gradientStart: '#FF6B00',
  gradientEnd: '#FF8F3D',
  primary: '#FF6B00',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#1C1C2E',
  subtext: '#6B7280',
  border: '#E5E7EB',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  avatarRing: 'rgba(255,255,255,0.6)',
  chipBg: 'rgba(255,255,255,0.2)',
  decorCircle: 'rgba(255,255,255,0.07)',
};

const DARK = {
  gradientStart: '#101524',
  gradientEnd: '#05070D',
  primary: '#FF6B00',
  background: '#05070d',
  card: '#101524',
  text: '#F0F4FF',
  subtext: '#8A93B0',
  border: '#2A3050',
  danger: '#FF6B6B',
  dangerBg: '#2D1515',
  avatarRing: 'rgba(255,255,255,0.3)',
  chipBg: 'rgba(255,255,255,0.12)',
  decorCircle: 'rgba(255,255,255,0.05)',
};

function ProfileItem({ label, value, iconName, library = 'Ionicons', colors, isLast = false }: any) {
  return (
    <View style={[itemStyles.row, !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <View style={[itemStyles.iconWrap, { backgroundColor: colors.primary + '18' }]}>
        {library === 'Ionicons' ? (
          <Ionicons name={iconName} size={18} color={colors.primary} />
        ) : (
          <MaterialCommunityIcons name={iconName} size={18} color={colors.primary} />
        )}
      </View>
      <View style={itemStyles.textWrap}>
        <Text style={[itemStyles.label, { color: colors.subtext }]}>{label}</Text>
        <Text style={[itemStyles.value, { color: colors.text }]} numberOfLines={1}>{value || '—'}</Text>
      </View>
    </View>
  );
}

const itemStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  iconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  textWrap: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', letterSpacing: 0.4, marginBottom: 2 },
  value: { fontSize: 15, fontWeight: '700' },
});

export default function ProfileScreen({ navigation, onLogout }: any) {
  const { darkMode, toggleTheme } = useContext(ThemeContext);
  const colors = darkMode ? DARK : LIGHT;

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deviceId, setDeviceId] = useState('');

  const headerAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loadData = async () => {
      try {
        // 1. Fetch individual keys stored during Register/Login
        const name = await AsyncStorage.getItem('userName');
        const mobile = await AsyncStorage.getItem('userMobile');

        // 2. Also check for the full object if available
        const storedData = await AsyncStorage.getItem('registeredUser');
        const parsed = storedData ? JSON.parse(storedData) : null;

        // 3. Set the state using real data with fallbacks
        setUser({
          fullName: name || parsed?.name || 'User',
          email: parsed?.email || 'N/A',
          phone: mobile || parsed?.mobile || 'N/A',
          accountType: 'Advertiser', // Static or from parsed data
        });

        // Capture Device ID as per original logic
        const id = Platform.OS === 'android' ? await Application.getAndroidId() : 'iOS-Device';
        setDeviceId(id || 'DEV-UNKNOWN');
      } catch (e) {
        console.error('Profile load error:', e);
      } finally {
        setLoading(false);
        Animated.parallel([
          Animated.timing(headerAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
          Animated.timing(contentAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]).start();
      }
    };
    loadData();
  }, []);

  // Inside ProfileScreen.tsx, find the handleLogout function:
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          // Clear ALL session related keys
          await AsyncStorage.multiRemove([
            'registeredUser',
            'userSession',
            'session_token',
            'userName',
            'userMobile'
          ]);

          // Redirect to Login stack
          // navigation.replace('Login');
          if (onLogout) {
            onLogout();
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.subtext }}>Loading Profile...</Text>
      </View>
    );
  }

  const initials = user?.fullName?.split(' ').map((w: any) => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={colors.gradientStart} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: headerAnim, overflow: 'visible' }}>
          <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.header}>
            <View style={styles.headerTopRow}>
              <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                <Ionicons name="chevron-back" size={24} color="#FFF" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>MY PROFILE</Text>
              <View style={logoStyles.wrapper}>
                <View style={logoStyles.glowOuter} />
                <View style={logoStyles.glowInner} />
                <Image
                  source={require('./logo__2_-removebg-preview.png')}
                  style={logoStyles.logoImage}
                  resizeMode="contain"
                />
              </View>
            </View>
            <View style={[styles.decorCircle1, { backgroundColor: colors.decorCircle }]} />
          </LinearGradient>

          <View style={styles.avatarWrapper}>
            <View style={[styles.avatarRing, { borderColor: colors.avatarRing }]}>
              <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </LinearGradient>
            </View>
          </View>
        </Animated.View>

        <Animated.View style={{
          opacity: contentAnim,
          transform: [{ translateY: contentAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        }}>
          <View style={styles.identityBlock}>
            <Text style={[styles.userName, { color: colors.text }]}>{user?.fullName}</Text>
            <Text style={[styles.userEmail, { color: colors.subtext }]}>{user?.email}</Text>
            <View style={[styles.accountChip, { backgroundColor: colors.primary + '15' }]}>
              <View style={styles.chipDot} />
              <Text style={[styles.chipText, { color: colors.primary }]}>{user?.accountType}</Text>
            </View>
          </View>

          <View style={styles.cardsArea}>
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <ProfileItem label="Full Name" value={user?.fullName} iconName="person-outline" colors={colors} />
              <ProfileItem label="Email" value={user?.email} iconName="mail-outline" colors={colors} />
              <ProfileItem label="Phone Number" value={user?.phone} iconName="call-outline" colors={colors} />
              <ProfileItem label="Account Type" value={user?.accountType} iconName="shield-checkmark-outline" colors={colors} />
              <ProfileItem label="Device ID" value={deviceId} iconName="hardware-chip-outline" colors={colors} isLast />
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 14, marginBottom: 4 }]}>
                <View style={styles.settingLeft}>
                  <View style={[styles.settingIconWrap, { backgroundColor: colors.primary + '18' }]}>
                    <Ionicons name={darkMode ? "moon-outline" : "sunny-outline"} size={20} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
                    <Text style={[styles.settingSubLabel, { color: colors.subtext }]}>{darkMode ? 'Enabled' : 'Disabled'}</Text>
                  </View>
                </View>
                <Switch
                  value={darkMode}
                  onValueChange={toggleTheme}
                  trackColor={{ false: '#CBD5E1', true: colors.primary }}
                  thumbColor={darkMode ? '#FFF' : '#F4F4F5'}
                />
              </View>

              <View style={[styles.settingRow, { paddingTop: 10 }]}>
                <View style={styles.settingLeft}>
                  <View style={[styles.settingIconWrap, { backgroundColor: colors.primary + '18' }]}>
                    <Ionicons name="rocket-outline" size={20} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={[styles.settingLabel, { color: colors.text }]}>App Version</Text>
                    <Text style={[styles.settingSubLabel, { color: colors.subtext }]}>1.0.4 (Production)</Text>
                  </View>
                </View>
              </View>
            </View>

            <TouchableOpacity style={[styles.logoutCard, { backgroundColor: colors.dangerBg }]} onPress={handleLogout} activeOpacity={0.85}>
              <View style={styles.logoutInner}>
                <Ionicons name="log-out-outline" size={22} color={colors.danger} />
                <Text style={[styles.logoutText, { color: colors.danger }]}>Logout Account</Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
        </Animated.View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flexGrow: 1 },
  header: { paddingTop: 16, paddingBottom: 60, paddingHorizontal: 20, position: 'relative', overflow: 'visible' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFF', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  headerLogo: { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  avatarWrapper: { position: 'absolute', bottom: -50, left: 0, right: 0, alignItems: 'center' },
  avatarRing: { width: 100, height: 100, borderRadius: 50, borderWidth: 4, padding: 2 },
  avatar: { width: '100%', height: '100%', borderRadius: 45, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: '#FFF' },
  decorCircle1: { position: 'absolute', width: 120, height: 120, borderRadius: 60, top: -20, right: -20 },
  identityBlock: { alignItems: 'center', paddingTop: 65, paddingBottom: 20 },
  userName: { fontSize: 22, fontWeight: '800' },
  userEmail: { fontSize: 14, marginTop: 2 },
  accountChip: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20, flexDirection: 'row', alignItems: 'center' },
  chipText: { fontSize: 12, fontWeight: '700' },
  cardsArea: { paddingHorizontal: 20, gap: 15 },
  card: { borderRadius: 20, padding: 15, elevation: 2 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingLabel: { fontSize: 15, fontWeight: '600' },
  logoutCard: { borderRadius: 20, padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  logoutText: { fontSize: 16, fontWeight: '700' },
  chipDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#22C55E', marginRight: 6 },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingIconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  settingSubLabel: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  logoutInner: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});

const logoStyles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    position: 'relative',
    marginRight: 4,
  },
  glowOuter: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFA94D',
    opacity: 0.9,
  },
  glowInner: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    opacity: 0.2,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 8,
  },
  logoImage: {
    width: 34,
    height: 34,
    borderRadius: 12,
    zIndex: 2,
  }
});