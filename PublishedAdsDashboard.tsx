import React, { useContext, useEffect, useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, StatusBar,
  Dimensions, ActivityIndicator, Alert, RefreshControl, Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './ThemeContext';
import { useFocusEffect } from '@react-navigation/native';
import API_BASE, { fetchPublishedAds as fetchPublishedAdsApi, deleteCampaign } from './api';
import { VideoView, useVideoPlayer } from 'expo-video';

const { width } = Dimensions.get('window');

function PublishedEmptyState({ navigation, darkMode, primary }: any) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
    ]).start();
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    );
    pulseAnimation.start();
    return () => pulseAnimation.stop();
  }, []);

  return (
    <View style={emptyStyles.container}>
      <Animated.View style={[emptyStyles.illustrationContainer, { opacity: fadeAnim, transform: [{ scale: scaleAnim }, { scale: pulseAnim }] }]}>
        <View style={[emptyStyles.iconCircle, { backgroundColor: '#FF6B0015' }]}>
          <Ionicons name="rocket" size={48} color={primary} />
        </View>
        <Animated.View style={[emptyStyles.sparkle, emptyStyles.sparkle1, { opacity: fadeAnim }]}><Ionicons name="star" size={16} color={primary} /></Animated.View>
        <Animated.View style={[emptyStyles.sparkle, emptyStyles.sparkle2, { opacity: fadeAnim }]}><Ionicons name="star" size={12} color={primary} /></Animated.View>
        <Animated.View style={[emptyStyles.sparkle, emptyStyles.sparkle3, { opacity: fadeAnim }]}><Ionicons name="star" size={14} color={primary} /></Animated.View>
      </Animated.View>
      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={[emptyStyles.title, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>Publish Your First Ad</Text>
        <Text style={[emptyStyles.subtitle, { color: darkMode ? '#4A5A7A' : '#64748B' }]}>Launch your campaign and start reaching local customers today</Text>
        <TouchableOpacity style={[emptyStyles.createButton, { backgroundColor: primary }]} onPress={() => navigation.navigate('CreateAd')} activeOpacity={0.8}>
          <Ionicons name="rocket" size={20} color="#FFFFFF" />
          <Text style={emptyStyles.createButtonText}>Launch First Campaign</Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={emptyStyles.featuresContainer}>
          <View style={emptyStyles.feature}><Ionicons name="people" size={20} color={primary} /><Text style={[emptyStyles.featureText, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>Reach Customers</Text></View>
          <View style={emptyStyles.feature}><Ionicons name="map" size={20} color={primary} /><Text style={[emptyStyles.featureText, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>Geo-Targeting</Text></View>
          <View style={emptyStyles.feature}><Ionicons name="analytics" size={20} color={primary} /><Text style={[emptyStyles.featureText, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>Real-Time Stats</Text></View>
        </View>
      </Animated.View>
    </View>
  );
}

function ExpiredEmptyState({ darkMode, primary }: any) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <View style={emptyStyles.container}>
      <Animated.View style={[emptyStyles.illustrationContainer, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={[emptyStyles.iconCircle, { backgroundColor: '#FF6B0015' }]}>
          <Ionicons name="hourglass-outline" size={48} color={primary} />
        </View>
      </Animated.View>
      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={[emptyStyles.title, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>No expired ads</Text>
        <Text style={[emptyStyles.subtitle, { color: darkMode ? '#4A5A7A' : '#64748B' }]}>Your ads will appear here once they reach their end date.</Text>
      </Animated.View>
    </View>
  );
}

function getStatusConfig(status: string) {
  switch (status) {
    case 'ACTIVE': return { label: 'Active', color: '#22C55E', bg: 'rgba(34, 197, 94, 0.15)' };
    case 'PENDING': return { label: 'Pending', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' };
    case 'INACTIVE': return { label: 'Inactive', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.15)' };
    case 'EXPIRED': return { label: 'Expired', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' };
    default: return { label: status, color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.15)' };
  }
}

function PublishedAdCard({ ad, theme, primary, border, onDelete, onRepublish }: any) {
  const mediaUri = ad.mediaUrls?.[0] || null;
  const isVideoAd = ad.type === 'Video Ad';
  const statusConfig = getStatusConfig(ad.status);

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: border }]}>
      <View style={styles.mediaContainer}>
        {mediaUri ? (
          <Image source={{ uri: mediaUri }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.imagePlaceholder, { backgroundColor: theme.card, borderBottomColor: border }]}>
            <Ionicons name={isVideoAd ? 'videocam-outline' : 'image-outline'} size={40} color={border} />
            <Text style={{ color: border, fontSize: 12, marginTop: 8 }}>No Preview</Text>
          </View>
        )}
        {isVideoAd && mediaUri && (
          <View style={styles.playOverlay}>
            <View style={styles.playIconCircle}><Ionicons name="play" size={24} color="#FFF" /></View>
          </View>
        )}
        <View style={[styles.typeBadge, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          <Text style={styles.typeText}>{ad.type?.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.cardInfo}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>{ad.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: statusConfig.color }]} />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
          </View>
        </View>
        <Text style={[styles.desc, { color: theme.subtext }]} numberOfLines={2}>{ad.description}</Text>
        <View style={[styles.divider, { backgroundColor: border }]} />
        <View style={styles.metaRow}>
          <View style={{ flexDirection: 'row', gap: 12, flex: 1 }}>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={14} color={primary} />
              <Text style={[styles.metaText, { color: theme.subtext }]}>
                {ad.publication?.startDate ? new Date(ad.publication.startDate).toLocaleDateString('en-GB') : 'N/A'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="map-marker-radius-outline" size={14} color={primary} />
              <Text style={[styles.metaText, { color: theme.subtext }]}>
                {ad.publication?.radiusMeters ? `${(ad.publication.radiusMeters / 1000).toFixed(1)} km` : '0 km'}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {ad.status === 'EXPIRED' ? (
              <TouchableOpacity style={styles.statsBtn} onPress={() => onRepublish(ad)}>
                <Ionicons name="refresh-circle" size={16} color={primary} />
                <Text style={[styles.metaText, { color: primary, fontWeight: '700' }]}>Republish</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.statsBtn}>
                <Ionicons name="stats-chart" size={14} color={primary} />
                <Text style={[styles.metaText, { color: primary, fontWeight: '700' }]}>Analytics</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => onDelete(ad._id)} style={{ padding: 4 }}>
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function MyAdsScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { darkMode } = useContext(ThemeContext);
  const [ads, setAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'Active' | 'Expired'>('Active');

  const bg = darkMode ? '#05070d' : '#F8FAFC';
  const cardBg = darkMode ? '#101524' : '#FFFFFF';
  const border = darkMode ? '#2A3050' : '#E2E8F0';
  const titleC = darkMode ? '#F0F4FF' : '#0F172A';
  const subC = darkMode ? '#8A93B0' : '#64748B';
  const primary = '#FF6B00';

  const fetchPublishedAds = async () => {
    try {
      const token = await AsyncStorage.getItem('session_token');
      const userDataStr = await AsyncStorage.getItem('userData');
      if (!token || !userDataStr) { setAds([]); return; }

      const userData = JSON.parse(userDataStr);
      const uid = userData.uid || userData._id || userData.id;

      const response = await fetchPublishedAdsApi(uid, token);
      const resData = response.data;

      if (resData?.success && resData?.data) {
        const now = new Date();

        // ✅ Sort newest first
        const sorted = [...resData.data].sort(
          (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        // ✅ Status logic — only 1 ACTIVE at a time
        let activeAssigned = false;

        const mappedAds = sorted.map((ad: any) => {
          const startDate = new Date(ad.dateRange?.fromDate || ad.createdAt);
          const endDate = new Date(ad.dateRange?.toDate || ad.createdAt);

          let statusStr: string;
          if (endDate < now) {
            statusStr = 'EXPIRED';
          } else if (startDate > now) {
            statusStr = 'PENDING';
          } else if (!activeAssigned) {
            statusStr = 'ACTIVE';
            activeAssigned = true;
          } else {
            statusStr = 'INACTIVE';
          }

          // ✅ Fix in PublishedAdsDashboard.tsx — detect by UID (guaranteed) + code as fallback
          const TEXT_UID = 'fa2d8d92-bfd7-48af-aad1-8a55c84d436d';
          const VIDEO_UID = 'f91cf072-c131-48f5-ae1b-3bd9434e47ac';
          const BANNER_UID = '6707daa0-7efa-4ccd-990d-a97cdb4f0dc7';

          const adTypeUid = ad.advertisementId?.adType?.uid || ad.advertisementId?.adType;
          const adTypeCode = ad.advertisementId?.adType?.code || '';

          let mediaType = 'Text Ad';
          if (adTypeUid === VIDEO_UID || adTypeCode === 'VIDEO' || ad.advertisementId?.content?.videoLink) {
            mediaType = 'Video Ad';
          } else if (adTypeUid === BANNER_UID || adTypeCode === 'BANNER' || ad.advertisementId?.content?.banners?.length > 0) {
            mediaType = 'Banner Ad';
          }

          return {
            _id: ad._id,
            uid: ad.uid,
            title: ad.advertisementId?.title || 'Untitled Campaign',
            description: ad.advertisementId?.description || 'No description available.',
            type: mediaType,
            status: statusStr,
            createdAt: ad.createdAt,
            publication: {
              startDate: ad.dateRange?.fromDate,
              endDate: ad.dateRange?.toDate,
              radiusMeters: ad.location?.range || 0,
              targetLat: typeof ad.location?.lat === 'string' ? parseFloat(ad.location.lat) : (ad.location?.lat || 0),
              targetLng: typeof ad.location?.lng === 'string' ? parseFloat(ad.location.lng) : (ad.location?.lng || 0),
            },
            mediaUrls: ad.advertisementId?.thumbnail?.url ? [ad.advertisementId.thumbnail.url] : [],
          };
        });

        setAds(mappedAds);
      } else {
        setAds([]);
      }
    } catch (error) {
      console.error('Fetch published ads error:', error);
      setAds([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchPublishedAds(); }, []);

  // ✅ Re-fetch when screen comes into focus (after publish)
  useFocusEffect(
    React.useCallback(() => {
      fetchPublishedAds();
    }, [])
  );

  // ✅ Real delete — remove from UI immediately, then call API
  const handleDeleteAd = (adId: string) => {
    Alert.alert("Delete Campaign", "Are you sure you want to delete this published ad?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          // ✅ Remove from UI immediately — won't come back on re-fetch
          setAds(prevAds => prevAds.filter(ad => ad._id !== adId));
          try {
            const token = await AsyncStorage.getItem('session_token') || '';
            const res = await deleteCampaign(adId, token);
            if (!res?.data?.success) {
              console.warn('Delete campaign warning:', res?.data?.message);
              fetchPublishedAds();
            }
          } catch (error) {
            console.error('Delete campaign error:', error);
            Alert.alert("Error", "Could not delete campaign.");
            fetchPublishedAds();
          }
        }
      }
    ]);
  };

  const handleRepublish = (ad: any) => {
    navigation.navigate('AdPublish', {
      adId: ad._id,
      selectedLocation: {
        latitude: ad.publication?.targetLat,
        longitude: ad.publication?.targetLng,
        radius: ad.publication?.radiusMeters || 1500,
        address: 'Previous target area',
      }
    });
  };

  const themeColors = { card: cardBg, text: titleC, subtext: subC };

  // ✅ Active tab = ACTIVE + PENDING + INACTIVE, Expired tab = EXPIRED
  const displayedAds = ads.filter(ad => {
    if (filter === 'Active') return ['ACTIVE', 'PENDING', 'INACTIVE'].includes(ad.status);
    if (filter === 'Expired') return ad.status === 'EXPIRED';
    return true;
  });

  if (loading) return (
    <View style={[styles.container, { backgroundColor: bg, justifyContent: 'center' }]}>
      <ActivityIndicator size="large" color={primary} />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { paddingTop: insets.top + 10, borderBottomColor: border, backgroundColor: cardBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { borderColor: border }]}>
          <Ionicons name="chevron-back" size={22} color={titleC} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>My Published Ads</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchPublishedAds(); }} colors={[primary]} />}
      >
        <View style={styles.statsOverview}>
          <Text style={[styles.greeting, { color: titleC }]}>Campaign Overview</Text>
          <Text style={[styles.subtext, { color: subC }]}>Manage and track your active geo-targeted ads</Text>
        </View>

        <View style={[styles.filterTabsContainer, { backgroundColor: darkMode ? '#1E293B' : '#E2E8F0' }]}>
          <TouchableOpacity style={[styles.filterTab, filter === 'Active' && [styles.filterTabActive, { backgroundColor: cardBg }]]} onPress={() => setFilter('Active')}>
            <Text style={[styles.filterTabText, filter === 'Active' ? { color: primary } : { color: subC }]}>Active Ads</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterTab, filter === 'Expired' && [styles.filterTabActive, { backgroundColor: cardBg }]]} onPress={() => setFilter('Expired')}>
            <Text style={[styles.filterTabText, filter === 'Expired' ? { color: primary } : { color: subC }]}>Expired Ads</Text>
          </TouchableOpacity>
        </View>

        {displayedAds.length === 0 ? (
          filter === 'Active' ? (
            <PublishedEmptyState navigation={navigation} darkMode={darkMode} primary={primary} />
          ) : (
            <ExpiredEmptyState darkMode={darkMode} primary={primary} />
          )
        ) : (
          displayedAds.map((ad) => (
            <PublishedAdCard
              key={ad._id} ad={ad} theme={themeColors} primary={primary} border={border}
              onDelete={handleDeleteAd}
              onRepublish={handleRepublish}
            />
          ))
        )}

        <TouchableOpacity style={[styles.addNewBtn, { borderColor: primary, backgroundColor: darkMode ? '#FF6B0015' : '#FF6B0015' }]} onPress={() => navigation.navigate('CreateAd')}>
          <Ionicons name="add-circle" size={24} color={primary} />
          <Text style={[styles.addNewText, { color: primary }]}>Publish New Campaign</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, elevation: 2 },
  backBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  scrollContent: { padding: 20 },
  statsOverview: { marginBottom: 16 },
  greeting: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  subtext: { fontSize: 14, marginTop: 4 },
  filterTabsContainer: { flexDirection: 'row', borderRadius: 12, padding: 4, marginBottom: 24 },
  filterTab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  filterTabActive: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  filterTabText: { fontSize: 14, fontWeight: '700' },
  card: { borderRadius: 24, borderWidth: 1, marginBottom: 20, overflow: 'hidden', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
  mediaContainer: { width: '100%', height: 180, position: 'relative' },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1 },
  playOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  playIconCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  typeBadge: { position: 'absolute', top: 12, left: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  typeText: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  cardInfo: { padding: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '800', flex: 1, marginRight: 10 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  statusText: { fontSize: 11, fontWeight: '800' },
  desc: { fontSize: 13, lineHeight: 18, marginBottom: 16 },
  divider: { height: 1, width: '100%', marginBottom: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600' },
  statsBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addNewBtn: { height: 60, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 10 },
  addNewText: { fontSize: 16, fontWeight: '800' },
});

const emptyStyles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 60, minHeight: 500 },
  illustrationContainer: { alignItems: 'center', justifyContent: 'center', marginBottom: 40, position: 'relative' },
  iconCircle: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  sparkle: { position: 'absolute' },
  sparkle1: { top: 10, right: 20, transform: [{ rotate: '15deg' }] },
  sparkle2: { top: 30, left: 15, transform: [{ rotate: '-20deg' }] },
  sparkle3: { bottom: 20, right: 10, transform: [{ rotate: '45deg' }] },
  title: { fontSize: 28, fontWeight: '900', textAlign: 'center', marginBottom: 12, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, textAlign: 'center', lineHeight: 24, marginBottom: 40, paddingHorizontal: 20 },
  createButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 16, gap: 12, marginBottom: 40, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 6 },
  createButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  featuresContainer: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', paddingHorizontal: 20 },
  feature: { alignItems: 'center', gap: 8 },
  featureText: { fontSize: 14, fontWeight: '600' },
});