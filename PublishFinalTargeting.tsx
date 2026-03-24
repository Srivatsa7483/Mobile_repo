import React, { useState, useContext, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './ThemeContext';
import API_BASE, { createCampaign } from './api';
import LottieView from 'lottie-react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

// ── ROCKET LAUNCH ANIMATION COMPONENT ─────────────────────────────────────
const RocketLaunchAnimation = ({ visible, onComplete }: any) => {
  if (!visible) return null;

  return (
    <View style={rocketStyles.overlay}>
      <View style={rocketStyles.lottieContainer}>
        <LottieView
          source={require('./Rocket Launch.json')}
          autoPlay={true}
          loop={false}
          style={rocketStyles.lottie}
          onAnimationFinish={onComplete}
        />
      </View>
      <View style={rocketStyles.textContainer}>
        <Text style={rocketStyles.launchText}>Your Ad is Publishing!</Text>
        <Text style={rocketStyles.subText}>Reaching local customers...</Text>
      </View>
    </View>
  );
};

export default function AdPublishScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { darkMode } = useContext(ThemeContext);

  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  });
  const [showStart, setShowStart] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [launching, setLaunching] = useState(false);

  const [targeting, setTargeting] = useState({
    address: 'Tap to select target area',
    latitude: 12.9716,
    longitude: 77.5946,
    radius: 1500,
  });

  useEffect(() => {
    if (route.params?.selectedLocation) {
      setTargeting(route.params.selectedLocation);
    }
  }, [route.params?.selectedLocation]);

  const primary = '#FF6B00';
  const cardBg = darkMode ? '#141929' : '#FFFFFF';
  const border = darkMode ? '#2A3050' : '#E2E8F0';
  const titleC = darkMode ? '#D0DFFF' : '#0F172A';
  const inputText = darkMode ? '#C0D4F0' : '#0F172A';

  const handlePublish = async () => {
    const finalAdId = route.params?.adId || route.params?.selectedAd?._id || route.params?.selectedAd?.uid;

    if (!finalAdId) {
      Alert.alert('Missing Ad', 'No ad ID found. Please go back and try again.');
      return;
    }

    // Validate location is selected
    if (targeting.address === 'Tap to select target area') {
      Alert.alert('Missing Location', 'Please select a target area before publishing.');
      return;
    }

    setLaunching(true);

    try {
      const token = await AsyncStorage.getItem('session_token') || '';

      const payload = {
        advertisementId: finalAdId,
        dateRange: {
          fromDate: startDate.toISOString(),
          toDate: endDate.toISOString()
        },
        location: {
          lat: targeting.latitude,
          lng: targeting.longitude,
          locationName: targeting.address || "Selected Target Area",
          range: targeting.radius
        },
        compaignsStatus: "PENDING",
        createdThrough: "WEB"
      };

      const response = await createCampaign(payload, token);
      const data = response.data;

      if (!data?.success) {
        setLaunching(false);
        Alert.alert('Failed', data?.message || 'Could not publish ad campaign.');
        return;
      }

      // ✅ Success — animation will complete and navigate
    } catch (err) {
      setLaunching(false);
      Alert.alert('Error', 'Network error. Please try again.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: darkMode ? '#0D1120' : '#F8FAFC' }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      {/* ✅ Rocket animation — on complete, navigate to PublishedAds with refresh flag */}
      <RocketLaunchAnimation
        visible={launching}
        onComplete={() => {
          setLaunching(false);
          // ✅ Navigate and pass timestamp so PublishedAds screen knows to refresh
          navigation.navigate('PublishedAds', { refreshedAt: Date.now() });
        }}
      />

      <View style={[styles.header, { paddingTop: insets.top + 10, borderBottomColor: border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={titleC} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>Publish Ad</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: 20 }}
        enableOnAndroid={true}
        extraScrollHeight={20}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionHeading, { color: titleC }]}>Final Step</Text>

        {/* Targeting Summary Card */}
        <TouchableOpacity
          style={[styles.contentCard, { backgroundColor: cardBg, borderColor: primary, borderWidth: 1.5 }]}
          onPress={() => navigation.navigate('MapSelection', { adId: route.params?.adId })}
        >
          <View style={styles.sectionTitleRow}>
            <Ionicons name="location" size={20} color={primary} />
            <Text style={[styles.sectionTitle, { color: titleC }]}>Target Area</Text>
            <Ionicons name="chevron-forward" size={18} color={primary} style={{ marginLeft: 'auto' }} />
          </View>

          <View style={styles.summaryBox}>
            <Text style={[styles.addressText, { color: inputText }]} numberOfLines={2}>{targeting.address}</Text>
            <View style={styles.metaRow}>
              <View style={[styles.badge, { backgroundColor: primary + '15' }]}>
                <Text style={{ color: primary, fontSize: 11, fontWeight: '700' }}>Radius: {targeting.radius}m</Text>
              </View>
              <Text style={styles.coordText}>{targeting.latitude.toFixed(4)}, {targeting.longitude.toFixed(4)}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Schedule Section */}
        <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border, marginTop: 16 }]}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="calendar" size={20} color={primary} />
            <Text style={[styles.sectionTitle, { color: titleC }]}>Publication Period</Text>
          </View>
          <View style={styles.dateRow}>
            <TouchableOpacity onPress={() => setShowStart(true)} style={[styles.dateInput, { borderColor: border }]}>
              <Text style={{ color: inputText }}>{startDate.toLocaleDateString('en-GB')}</Text>
              <Ionicons name="calendar-outline" size={18} color={primary} />
            </TouchableOpacity>
            <View style={{ width: 12 }} />
            <TouchableOpacity onPress={() => setShowEnd(true)} style={[styles.dateInput, { borderColor: border }]}>
              <Text style={{ color: inputText }}>{endDate.toLocaleDateString('en-GB')}</Text>
              <Ionicons name="calendar-outline" size={18} color={primary} />
            </TouchableOpacity>
          </View>
        </View>

        {showStart && (
          <DateTimePicker
            value={startDate}
            mode="date"
            minimumDate={new Date()}
            onChange={(e, d) => {
              setShowStart(false);
              if (d) {
                setStartDate(d);
                if (endDate < d) setEndDate(d);
              }
            }}
          />
        )}
        {showEnd && (
          <DateTimePicker
            value={endDate}
            mode="date"
            minimumDate={(() => {
              const minEndDate = new Date(startDate);
              minEndDate.setDate(minEndDate.getDate() + 1);
              return minEndDate;
            })()}
            onChange={(e, d) => {
              setShowEnd(false);
              if (d) setEndDate(d);
            }}
          />
        )}

        <View style={{ height: 100 }} />
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { backgroundColor: cardBg, borderTopColor: border, paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity
          style={[styles.publishBtn, launching && { opacity: 0.6 }]}
          onPress={handlePublish}
          disabled={launching}
        >
          {launching
            ? <ActivityIndicator color="#FFF" />
            : <>
              <Text style={styles.publishBtnText}>Confirm & Publish Ad</Text>
              <Ionicons name="rocket" size={20} color="#FFF" />
            </>
          }
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionHeading: { fontSize: 24, fontWeight: '800', marginBottom: 20 },
  contentCard: { padding: 18, borderRadius: 20, borderWidth: 1 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  summaryBox: { padding: 12, backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 12 },
  addressText: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  coordText: { fontSize: 11, color: '#64748B' },
  dateRow: { flexDirection: 'row' },
  dateInput: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, height: 48, borderRadius: 12, borderWidth: 1.5 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, borderTopWidth: 1 },
  publishBtn: { height: 56, borderRadius: 16, backgroundColor: '#FF6B00', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  publishBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});

const rocketStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  lottieContainer: { width: 200, height: 200, justifyContent: 'center', alignItems: 'center' },
  lottie: { width: 200, height: 200 },
  textContainer: { position: 'absolute', bottom: 100, alignItems: 'center', justifyContent: 'center' },
  launchText: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', marginBottom: 8, textAlign: 'center' },
  subText: { fontSize: 16, color: '#E2E8F0', textAlign: 'center' },
});