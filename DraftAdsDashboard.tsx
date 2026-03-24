import React, { useContext, useEffect, useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, Image,
  Dimensions, ActivityIndicator, Alert, RefreshControl, BackHandler,
  Animated, Modal, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './ThemeContext';
import API_BASE, { fetchAdvertisements, deleteAdvertisement } from './api';
import EditAdModal from './EditAdModal';
import { VideoView, useVideoPlayer } from 'expo-video';

const { width } = Dimensions.get('window');

function EmptyState({ navigation, darkMode, primary, hasPublishedAds }: any) {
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
    <View style={emptyStateStyles.container}>
      <Animated.View style={[emptyStateStyles.illustrationContainer, { opacity: fadeAnim, transform: [{ scale: scaleAnim }, { scale: pulseAnim }] }]}>
        <View style={[emptyStateStyles.iconCircle, { backgroundColor: '#FF6B0015' }]}>
          <Ionicons name="sparkles" size={48} color={primary} />
        </View>
        <Animated.View style={[emptyStateStyles.sparkle, emptyStateStyles.sparkle1, { opacity: fadeAnim }]}><Ionicons name="star" size={16} color={primary} /></Animated.View>
        <Animated.View style={[emptyStateStyles.sparkle, emptyStateStyles.sparkle2, { opacity: fadeAnim }]}><Ionicons name="star" size={12} color={primary} /></Animated.View>
        <Animated.View style={[emptyStateStyles.sparkle, emptyStateStyles.sparkle3, { opacity: fadeAnim }]}><Ionicons name="star" size={14} color={primary} /></Animated.View>
      </Animated.View>
      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={[emptyStateStyles.title, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>{hasPublishedAds ? "Create your ad" : "Create Your First Ad"}</Text>
        <Text style={[emptyStateStyles.subtitle, { color: darkMode ? '#4A5A7A' : '#64748B' }]}>{hasPublishedAds ? "Reach more customers by publishing a new ad." : "Start promoting your business in minutes."}</Text>
        <TouchableOpacity style={[emptyStateStyles.createButton, { backgroundColor: primary }]} onPress={() => navigation.navigate('CreateAd')} activeOpacity={0.8}>
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={emptyStateStyles.createButtonText}>{hasPublishedAds ? "Create New Ad" : "Create Your First Ad"}</Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </TouchableOpacity>
        {!hasPublishedAds && (
          <View style={emptyStateStyles.featuresContainer}>
            <View style={emptyStateStyles.feature}><Ionicons name="videocam" size={20} color={primary} /><Text style={[emptyStateStyles.featureText, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>Video Ads</Text></View>
            <View style={emptyStateStyles.feature}><Ionicons name="image" size={20} color={primary} /><Text style={[emptyStateStyles.featureText, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>Image Ads</Text></View>
            <View style={emptyStateStyles.feature}><Ionicons name="location" size={20} color={primary} /><Text style={[emptyStateStyles.featureText, { color: darkMode ? '#D0DFFF' : '#0F172A' }]}>Local Targeting</Text></View>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

function DraftAdCard({ ad, theme, primary, border, onPublish, onDelete, onEdit }: any) {
  const mediaUri = ad.mediaUrls?.[0] || null;
  const isVideoAd = ad.type === 'Video Ad';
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
          <View style={[styles.statusBadge, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
            <View style={[styles.statusDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={[styles.statusText, { color: '#F59E0B' }]}>{ad.status}</Text>
          </View>
        </View>
        <Text style={[styles.desc, { color: theme.subtext }]} numberOfLines={2}>{ad.description}</Text>
        <View style={[styles.divider, { backgroundColor: border }]} />
        <View style={styles.metaRow}>
          <View style={[{ flex: 1, justifyContent: 'center' }]}>
            {ad.companyLogo ? (
              <Image source={{ uri: ad.companyLogo }} style={{ width: 44, height: 44, borderRadius: 22 }} resizeMode="cover" />
            ) : (
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: primary + '20', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="business" size={20} color={primary} />
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]} onPress={() => onEdit(ad.rawAd)}>
              <Ionicons name="pencil" size={18} color="#3B82F6" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]} onPress={() => onDelete(ad._id)}>
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.publishBtn, { backgroundColor: primary }]} onPress={() => onPublish(ad)}>
              <Text style={styles.publishBtnText}>Publish Now</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function CreatedAdsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { darkMode } = useContext(ThemeContext);
  const [ads, setAds] = useState<any[]>([]);
  const [hasPublishedAds, setHasPublishedAds] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingAd, setEditingAd] = useState<any>(null);
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedDuration, setSelectedDuration] = useState<string>('All');
  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [appliedTypes, setAppliedTypes] = useState<string[]>([]);
  const [appliedDuration, setAppliedDuration] = useState<string>('All');
  const [appliedCustomDate, setAppliedCustomDate] = useState<Date | null>(null);

  const bg = darkMode ? '#05070d' : '#F8FAFC';
  const cardBg = darkMode ? '#101524' : '#FFFFFF';
  const border = darkMode ? '#2A3050' : '#E2E8F0';
  const titleC = darkMode ? '#F0F4FF' : '#0F172A';
  const subC = darkMode ? '#8A93B0' : '#64748B';
  const primary = '#FF6B00';

  const toggleType = (type: string) => setSelectedTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  const applyFilters = () => { setAppliedTypes(selectedTypes); setAppliedDuration(selectedDuration); setAppliedCustomDate(customDate); setIsFilterVisible(false); };
  const resetFiltersAndClose = () => { setSelectedTypes([]); setSelectedDuration('All'); setCustomDate(null); setAppliedTypes([]); setAppliedDuration('All'); setAppliedCustomDate(null); setIsFilterVisible(false); };
  const resetFilters = () => { setSelectedTypes([]); setSelectedDuration('All'); setCustomDate(null); setAppliedTypes([]); setAppliedDuration('All'); setAppliedCustomDate(null); };

  const filteredAds = ads.filter(ad => {
    if (appliedTypes.length > 0 && !appliedTypes.includes(ad.type)) return false;
    if (appliedDuration !== 'All') {
      let adDate = new Date();
      if (ad.createdAt) adDate = new Date(ad.createdAt);
      const now = new Date(); now.setHours(0, 0, 0, 0);
      if (appliedDuration === 'Last 5 Days') { const d = new Date(); d.setDate(now.getDate() - 5); if (adDate < d) return false; }
      else if (appliedDuration === 'Older') { const d = new Date(); d.setDate(now.getDate() - 5); if (adDate >= d) return false; }
      else if (appliedDuration === 'Custom Date' && appliedCustomDate) {
        if (adDate.getFullYear() !== appliedCustomDate.getFullYear() || adDate.getMonth() !== appliedCustomDate.getMonth() || adDate.getDate() !== appliedCustomDate.getDate()) return false;
      }
    }
    return true;
  });

  const fetchAds = async () => {
    try {
      const token = await AsyncStorage.getItem('session_token');
      if (!token) return;
      const res = await fetchAdvertisements(token);
      if (res?.data?.success && Array.isArray(res.data.data)) {
        const drafts = res.data.data.map((item: any) => {
          let typeLabel = 'Ad';
          if (item.adType?.code === 'TEXT' || item.adType?.name === 'Simple Text') typeLabel = 'Simple Text Ad';
          else if (item.adType?.code === 'VIDEO' || item.adType?.name === 'Video') typeLabel = 'Video Ad';
          else if (item.adType?.code === 'BANNER' || item.adType?.name === 'Banner Ad') typeLabel = 'Banner Ad';
          else if (item.adType?.name) typeLabel = `${item.adType.name} Ad`;
          return {
            _id: item._id, uid: item.uid,
            title: item.title || 'Untitled Ad',
            description: item.description || '',
            type: typeLabel, status: 'Draft',
            createdAt: item.createdAt,
            mediaUrls: [item.thumbnail?.url || null],
            companyName: item.company?.name || '',
            companyLogo: item.company?.companyLogo?.url || null,
            rawAd: item,
          };
        });
        setAds(drafts.reverse());
        setHasPublishedAds(drafts.length > 0);
      }
    } catch (error) {
      Alert.alert("Error", "Could not load drafts");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ✅ Real delete — remove from UI first, then call API
  const handleDeleteAd = (adMongoId: string) => {
    Alert.alert("Delete Draft", "Are you sure you want to delete this draft ad?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          // ✅ Remove from local state immediately — won't come back on re-fetch
          setAds(prevAds => prevAds.filter(ad => ad._id !== adMongoId));
          try {
            const token = await AsyncStorage.getItem('session_token') || '';
            const res = await deleteAdvertisement(adMongoId, token);
            if (!res?.data?.success) {
              console.warn('Delete API warning:', res?.data?.message);
              // Re-fetch to restore if server rejected
              fetchAds();
            }
          } catch (error) {
            console.error('Delete ad error:', error);
            Alert.alert("Error", "Could not delete ad.");
            fetchAds();
          }
        }
      }
    ]);
  };

  useEffect(() => { fetchAds(); }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { navigation.navigate('MainApp'); return true; });
    return () => sub.remove();
  }, [navigation]);

  const themeColors = { card: cardBg, text: titleC, subtext: subC };

  if (loading) return (
    <View style={[styles.container, { backgroundColor: bg, justifyContent: 'center' }]}>
      <ActivityIndicator size="large" color={primary} />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { paddingTop: insets.top + 10, borderBottomColor: border, backgroundColor: cardBg }]}>
        <TouchableOpacity onPress={() => navigation.navigate('MainApp')} style={[styles.backBtn, { borderColor: border }]}>
          <Ionicons name="chevron-back" size={22} color={titleC} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>My Drafts</Text>
        <TouchableOpacity style={[styles.backBtn, { borderColor: border }]} onPress={() => setIsFilterVisible(true)}>
          <Ionicons name="filter" size={20} color={titleC} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAds(); }} colors={[primary]} />}
      >
        <View style={styles.statsOverview}>
          <Text style={[styles.greeting, { color: titleC }]}>Continue Creation</Text>
          <Text style={[styles.subtext, { color: subC }]}>Select a draft to set location and launch your campaign</Text>
        </View>

        {(appliedTypes.length > 0 || appliedDuration !== 'All') && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            {appliedTypes.map(t => (
              <View key={t} style={[styles.tag, { backgroundColor: primary + '20', borderColor: primary + '40' }]}>
                <Text style={[styles.tagText, { color: primary }]}>{t === 'Simple Text Ad' ? 'Text Ad' : t}</Text>
              </View>
            ))}
            {appliedDuration !== 'All' && (
              <View style={[styles.tag, { backgroundColor: primary + '20', borderColor: primary + '40' }]}>
                <Text style={[styles.tagText, { color: primary }]}>{appliedDuration === 'Custom Date' && appliedCustomDate ? appliedCustomDate.toLocaleDateString() : appliedDuration}</Text>
              </View>
            )}
            <TouchableOpacity onPress={resetFilters} style={{ justifyContent: 'center', marginLeft: 10, paddingRight: 20 }}>
              <Text style={{ color: subC, fontSize: 13, textDecorationLine: 'underline' }}>Clear All</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {filteredAds.length === 0 && ads.length > 0 ? (
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Ionicons name="search-outline" size={48} color={subC} />
            <Text style={{ color: titleC, fontSize: 16, marginTop: 12, fontWeight: '600' }}>No drafts found for selected filters.</Text>
            <TouchableOpacity onPress={resetFilters} style={{ marginTop: 16 }}>
              <Text style={{ color: primary, fontWeight: '700' }}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        ) : filteredAds.length === 0 ? (
          <EmptyState navigation={navigation} darkMode={darkMode} primary={primary} hasPublishedAds={hasPublishedAds} />
        ) : (
          filteredAds.map((ad) => (
            <DraftAdCard
              key={ad._id} ad={ad} theme={themeColors} primary={primary} border={border}
              onPublish={(selectedAd: any) => navigation.navigate('AdPublish', {
                adId: selectedAd.uid,
                adType: selectedAd.type === 'Simple Text Ad' ? 'Text' : selectedAd.type === 'Video Ad' ? 'Video' : 'Banner'
              })}
              onDelete={handleDeleteAd}
              onEdit={(rawAd: any) => setEditingAd(rawAd)}
            />
          ))
        )}

        <TouchableOpacity style={[styles.addNewBtn, { borderColor: primary, backgroundColor: darkMode ? '#FF6B0015' : '#FF6B0015' }]} onPress={() => navigation.navigate('CreateAd')}>
          <Ionicons name="add-circle" size={24} color={primary} />
          <Text style={[styles.addNewText, { color: primary }]}>Create New Draft</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={isFilterVisible} animationType="fade" transparent={true} onRequestClose={() => setIsFilterVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setIsFilterVisible(false)}>
          <TouchableOpacity activeOpacity={1} style={[styles.modalContent, { backgroundColor: cardBg, paddingBottom: insets.bottom || 20 }]}>
            <View style={[styles.modalHeader, { borderBottomColor: border }]}>
              <Text style={[styles.modalTitle, { color: titleC }]}>Filter Drafts</Text>
              <TouchableOpacity onPress={() => setIsFilterVisible(false)} style={styles.closeModalBtn}>
                <Ionicons name="close" size={20} color={titleC} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ padding: 20 }}>
              <Text style={[styles.filterGroupTitle, { color: titleC }]}>Ad Type</Text>
              {['Simple Text Ad', 'Video Ad', 'Banner Ad'].map(type => (
                <TouchableOpacity key={type} style={[styles.filterOption, { borderColor: border }]} onPress={() => toggleType(type)} activeOpacity={0.7}>
                  <Text style={[styles.filterOptionText, { color: titleC }]}>{type === 'Simple Text Ad' ? 'Text Ad' : type}</Text>
                  <Ionicons name={selectedTypes.includes(type) ? 'checkbox' : 'square-outline'} size={24} color={selectedTypes.includes(type) ? primary : subC} />
                </TouchableOpacity>
              ))}
              <Text style={[styles.filterGroupTitle, { color: titleC, marginTop: 24 }]}>Created Duration</Text>
              {['All', 'Last 5 Days', 'Older', 'Custom Date'].map(dur => (
                <TouchableOpacity key={dur} style={[styles.filterOption, { borderColor: border }]} onPress={() => setSelectedDuration(dur)} activeOpacity={0.7}>
                  <Text style={[styles.filterOptionText, { color: titleC }]}>{dur}</Text>
                  <Ionicons name={selectedDuration === dur ? 'radio-button-on' : 'radio-button-off'} size={24} color={selectedDuration === dur ? primary : subC} />
                </TouchableOpacity>
              ))}
              {selectedDuration === 'Custom Date' && (
                <View style={{ marginTop: 12, marginBottom: 20 }}>
                  <TouchableOpacity style={[styles.datePickerBtn, { borderColor: border, backgroundColor: bg }]} onPress={() => setShowPicker(true)}>
                    <Ionicons name="calendar-outline" size={20} color={primary} />
                    <Text style={{ color: titleC, marginLeft: 10, fontSize: 16, flex: 1 }}>{customDate ? customDate.toLocaleDateString() : 'Select a Date'}</Text>
                    <Ionicons name="chevron-down" size={18} color={subC} />
                  </TouchableOpacity>
                  {showPicker && <DateTimePicker value={customDate || new Date()} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={(event, date) => { if (Platform.OS === 'android') setShowPicker(false); if (date) setCustomDate(date); }} />}
                  {showPicker && Platform.OS === 'ios' && <TouchableOpacity onPress={() => setShowPicker(false)} style={styles.confirmDateBtn}><Text style={{ color: '#FFF', fontWeight: '700' }}>Confirm Date</Text></TouchableOpacity>}
                </View>
              )}
              <View style={{ height: 40 }} />
            </ScrollView>
            <View style={[styles.modalFooter, { borderTopColor: border, backgroundColor: bg }]}>
              <TouchableOpacity style={[styles.filterBtnOutline, { borderColor: border }]} onPress={resetFiltersAndClose}>
                <Text style={[styles.filterBtnOutlineText, { color: titleC }]}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.filterBtnSolid, { backgroundColor: primary }]} onPress={applyFilters}>
                <Text style={styles.filterBtnSolidText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <EditAdModal
        visible={!!editingAd}
        ad={editingAd}
        onClose={() => setEditingAd(null)}
        onSuccess={() => fetchAds()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, elevation: 2 },
  backBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  scrollContent: { padding: 20 },
  statsOverview: { marginBottom: 24 },
  greeting: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  subtext: { fontSize: 14, marginTop: 4 },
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
  publishBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, gap: 8 },
  publishBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  iconBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  addNewBtn: { height: 60, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 10 },
  addNewText: { fontSize: 16, fontWeight: '800' },
  tag: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8, flexDirection: 'row', alignItems: 'center' },
  tagText: { fontSize: 13, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  closeModalBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(128,128,128,0.1)', alignItems: 'center', justifyContent: 'center' },
  filterGroupTitle: { fontSize: 15, fontWeight: '800', marginBottom: 12, letterSpacing: 0.5 },
  filterOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1 },
  filterOptionText: { fontSize: 16, fontWeight: '500' },
  modalFooter: { flexDirection: 'row', padding: 20, borderTopWidth: 1, gap: 12 },
  filterBtnOutline: { flex: 1, paddingVertical: 16, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  filterBtnOutlineText: { fontSize: 16, fontWeight: '700' },
  filterBtnSolid: { flex: 2, paddingVertical: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  filterBtnSolidText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  datePickerBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, borderWidth: 1 },
  confirmDateBtn: { backgroundColor: '#FF6B00', padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 10 },
});

const emptyStateStyles = StyleSheet.create({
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