import React, { useState, useEffect, useRef, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Animated,
  RefreshControl,
  ImageSourcePropType,
  Image,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeContext } from './ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import API_BASE, { fetchPublishedAds, fetchAdvertisements } from './api';

const { width } = Dimensions.get("window");

// ── NAVIGATION TYPES ─────────────────────────────────────────────
export type NavKey = "home" | "create" | "publish" | "profile";

export interface NavItem {
  key: NavKey;
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: "home", label: "Home", icon: "home-outline" },
  { key: "create", label: "Create", icon: "add-circle-outline" },
  { key: "publish", label: "Publish", icon: "paper-plane-outline" },
  { key: "profile", label: "Profile", icon: "person-outline" },
];

// ── BEAUTIFUL EMPTY STATE COMPONENT ────────────────────────────────────────
const EmptyRecentActivity = ({ navigation, themeColors }: any) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Initial entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous pulse animation
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.03,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();

    return () => pulseAnimation.stop();
  }, []);

  const handleCreateAd = () => {
    // Add a nice press animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      navigation.navigate("CreateAd");
    });
  };

  return (
    <Animated.View
      style={[
        homeEmptyStyles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }, { scale: pulseAnim }],
        },
      ]}
    >
      {/* Magic Wand Icon */}
      <View style={[homeEmptyStyles.iconCircle, { backgroundColor: themeColors.card }]}>
        <Ionicons name="sparkles" size={36} color={themeColors.primary} />
      </View>

      {/* Sparkle decorations */}
      <Animated.View
        style={[
          homeEmptyStyles.sparkle,
          homeEmptyStyles.sparkle1,
          { opacity: fadeAnim },
        ]}
      >
        <Ionicons name="star" size={12} color={themeColors.primary} />
      </Animated.View>
      <Animated.View
        style={[
          homeEmptyStyles.sparkle,
          homeEmptyStyles.sparkle2,
          { opacity: fadeAnim },
        ]}
      >
        <Ionicons name="star" size={10} color={themeColors.primary} />
      </Animated.View>
      <Animated.View
        style={[
          homeEmptyStyles.sparkle,
          homeEmptyStyles.sparkle3,
          { opacity: fadeAnim },
        ]}
      >
        <Ionicons name="star" size={11} color={themeColors.primary} />
      </Animated.View>

      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={[homeEmptyStyles.title, { color: themeColors.text }]}>
          Create Your First Ad
        </Text>
        <Text style={[homeEmptyStyles.subtitle, { color: themeColors.subtext }]}>
          Start reaching local customers with stunning ads
        </Text>

        <TouchableOpacity
          style={[homeEmptyStyles.createButton, { backgroundColor: themeColors.primary }]}
          onPress={handleCreateAd}
          activeOpacity={0.8}
        >
          <Ionicons name="add-circle" size={18} color="#FFFFFF" />
          <Text style={homeEmptyStyles.createButtonText}>Create First Ad</Text>
          <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
};

// ── REUSABLE ACTIVITY CARD ───────────────────────────────────────
const FullWidthAdCard = ({ item, onPress, themeColors }: any) => (
  <TouchableOpacity
    style={[styles.fullAdCard, { backgroundColor: themeColors.card }]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={[styles.adAccent, { backgroundColor: item.color }]} />
    <View style={styles.fullAdContent}>
      <View style={styles.fullAdHeader}>
        <Text style={[styles.fullAdTitle, { color: themeColors.text }]}>{item.title}</Text>
        <View style={[styles.miniBadge, { backgroundColor: item.status === 'active' ? '#DCFCE7' : '#FEE2E2' }]}>
          <Text style={[styles.miniBadgeText, { color: item.status === 'active' ? '#15803D' : '#B91C1C' }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>
      <View style={styles.fullAdFooter}>
        <View style={styles.typeRow}>
          <Ionicons name={item.type?.includes('Video') ? "videocam" : "image"} size={14} color={themeColors.subtext} />
          <Text style={[styles.fullAdSub, { color: themeColors.subtext }]}>{item.type}</Text>
        </View>
        <Text style={[styles.fullAdDate, { color: themeColors.subtext }]}>{item.date}</Text>
      </View>
    </View>
    <Ionicons name="chevron-forward" size={20} color={themeColors.border} />
  </TouchableOpacity>
);

// ── MAIN SCREEN ──────────────────────────────────────────────────
const HomeScreen = ({ navigation }: any) => {
  const { colors: themeColors, darkMode } = useContext(ThemeContext);
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [activeTab, setActiveTab] = useState<NavKey>("home");
  const [userName, setUserName] = useState("User");
  const [recentAds, setRecentAds] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const headerAnim = useRef(new Animated.Value(0)).current;

  // 1. Fetch Registered Name
  useEffect(() => {
    const fetchUserData = async () => {
      const name = await AsyncStorage.getItem('userName');
      if (name) setUserName(name);
    };
    fetchUserData();
  }, [isFocused]);

  const fetchRecentActivity = async () => {
    try {
      const token = await AsyncStorage.getItem('session_token');
      const userDataStr = await AsyncStorage.getItem('userData');
      if (!token || !userDataStr) {
        setRefreshing(false);
        return;
      }

      const userData = JSON.parse(userDataStr);
      const uid = userData.uid || userData._id || userData.id;

      // Fetch both drafts and published ads
      const [draftsRes, publishedRes] = await Promise.all([
        fetchAdvertisements(token).catch(() => ({ data: { data: [] } })),
        fetchPublishedAds(uid, token).catch(() => ({ data: { data: [] } }))
      ]);

      const draftsRaw = draftsRes?.data?.success && Array.isArray(draftsRes.data.data) ? draftsRes.data.data : [];
      const publishedRaw = publishedRes?.data?.success && Array.isArray(publishedRes.data.data) ? publishedRes.data.data : [];

      const now = new Date();
      const twoDaysFromNow = new Date();
      twoDaysFromNow.setDate(now.getDate() + 2);

      let activeAssigned = false;

      // Map Published Ads
      const mappedPublished = publishedRaw.map((ad: any) => {
        const startDate = new Date(ad.dateRange?.fromDate || ad.createdAt);
        const endDate = new Date(ad.dateRange?.toDate || ad.createdAt);

        let statusStr: string;
        if (endDate < now) {
          statusStr = 'Expired';
        } else if (startDate > now) {
          statusStr = 'Pending';
        } else if (!activeAssigned) {
          statusStr = 'Published'; // UI handles this specific string well
          activeAssigned = true;
        } else {
          statusStr = 'Inactive';
        }

        let mediaType = 'Image Ad';
        if (ad.advertisementId?.adType?.code === 'VIDEO' || ad.advertisementId?.content?.videoLink) mediaType = 'Video Ad';
        else if (ad.advertisementId?.adType?.code === 'TEXT') mediaType = 'Simple Text Ad';
        else if (ad.advertisementId?.adType?.code === 'BANNER') mediaType = 'Banner Ad';

        return {
          _id: ad._id,
          title: ad.advertisementId?.title || 'Untitled Campaign',
          type: mediaType,
          status: statusStr,
          createdAt: ad.createdAt,
          publication: {
            startDate: ad.dateRange?.fromDate,
            endDate: ad.dateRange?.toDate,
          }
        };
      });

      // Map Drafts
      const mappedDrafts = draftsRaw.map((item: any) => {
        let typeLabel = 'Image Ad';
        if (item.adType?.code === 'TEXT' || item.adType?.name === 'Simple Text') typeLabel = 'Simple Text Ad';
        else if (item.adType?.code === 'VIDEO' || item.adType?.name === 'Video') typeLabel = 'Video Ad';
        else if (item.adType?.code === 'BANNER' || item.adType?.name === 'Banner Ad') typeLabel = 'Banner Ad';
        else if (item.adType?.name) typeLabel = `${item.adType.name} Ad`;

        return {
          _id: item._id,
          title: item.title || 'Untitled Ad',
          type: typeLabel,
          status: 'Draft',
          createdAt: item.createdAt,
        };
      });

      // Filter out drafts that are already published
      const publishedAdIds = new Set(publishedRaw.map((p: any) => p.advertisementId?._id));
      const filteredDrafts = mappedDrafts.filter(d => !publishedAdIds.has(d._id));

      const mergedAds = [...mappedPublished, ...filteredDrafts].sort(
        (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      // Show last 3 ads created/published
      setRecentAds(mergedAds.slice(0, 3));

      // Compute notifications for expiring/expired ads
      const expiringAds = mappedPublished.filter((ad: any) => {
        if (ad.status === 'Published' && ad.publication?.endDate) {
          const endDate = new Date(ad.publication.endDate);
          return endDate <= twoDaysFromNow;
        }
        if (ad.status === 'Expired') return true;
        return false;
      });
      
      setNotifications(expiringAds);

    } catch (error) {
      console.log("Activity Fetch Error:", error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      setActiveTab("home");
      fetchRecentActivity();
    }
  }, [isFocused]);

  useEffect(() => {
    Animated.timing(headerAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const handleTabPress = (key: NavKey): void => {
    setActiveTab(key);
    if (key === "home") return;

    const screenMap: Record<string, string> = {
      create: "CreateAd",
      publish: "PublishedAds", // Navigate to Published Ads dashboard
      profile: "Profile"
    };
    navigation.navigate(screenMap[key] as any);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* HEADER */}
      <Animated.View style={{ opacity: headerAnim }}>
        <LinearGradient colors={["#FF6B00", "#FF8F3D"]} style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <View style={styles.headerTopRow}>
            <View style={logoStyles.wrapper}>
              <View style={logoStyles.glowOuter} />
              <View style={logoStyles.glowInner} />
              <Image
                source={require('./logo__2_-removebg-preview.png')}
                style={logoStyles.logoImage}
                resizeMode="contain"
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
              <TouchableOpacity onPress={() => setShowNotifications(true)} style={styles.notificationBtn}>
                <Ionicons name="notifications-outline" size={28} color="#FFF" />
                {notifications.length > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{notifications.length}</Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.avatarBtn}
                onPress={() => { setActiveTab("profile"); navigation.navigate("Profile"); }}
              >
                <Text style={styles.avatarInitial}>{userName.charAt(0)}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.greetingText}>Hello, {userName} 👋</Text>
          <Text style={styles.subGreeting}>Manage your geo-targeted campaigns</Text>
        </LinearGradient>
      </Animated.View>

      {/* NOTIFICATIONS MODAL */}
      <Modal visible={showNotifications} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowNotifications(false)}>
          <View style={[styles.notificationDropdown, { backgroundColor: themeColors.card, marginTop: insets.top + 60 }]}>
            <Text style={[styles.notificationHeader, { color: themeColors.text }]}>Notifications</Text>
            {notifications.length === 0 ? (
              <Text style={{ color: themeColors.subtext, padding: 20, textAlign: 'center' }}>No new notifications</Text>
            ) : (
              <ScrollView style={{ maxHeight: 300 }}>
                {notifications.map(ad => {
                  const isExpired = new Date(ad.publication?.endDate) < new Date() || ad.status === 'Expired';
                  return (
                    <TouchableOpacity
                      key={ad._id}
                      style={[styles.notificationItem, { borderBottomColor: themeColors.border }]}
                      onPress={() => {
                        setShowNotifications(false);
                        navigation.navigate("PublishedAds");
                      }}
                    >
                      <Ionicons name={isExpired ? "alert-circle" : "warning"} size={20} color={isExpired ? "#EF4444" : "#F59E0B"} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={[styles.notificationTitle, { color: themeColors.text }]} numberOfLines={1}>{ad.title}</Text>
                        <Text style={{ color: themeColors.subtext, fontSize: 12 }}>
                          {isExpired ? 'Expired. Tap to republish.' : `Expiring soon. Tap to view and republish.`}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchRecentActivity(); }} />}
      >
        {/* MAIN ACTION BUTTONS */}
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={[styles.bigActionBtn, { backgroundColor: themeColors.card }]}
            onPress={() => navigation.navigate("CreatedAds")}
          >
            <LinearGradient colors={["#FFF4ED", "#FFEDD5"]} style={styles.iconCircle}>
              <Ionicons name="create" size={28} color="#FF6B00" />
            </LinearGradient>
            <Text style={[styles.actionLabel, { color: themeColors.text }]}>Created Ads</Text>
            <Text style={styles.actionDesc}>Drafts & Edits</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.bigActionBtn, { backgroundColor: themeColors.card }]}
            onPress={() => navigation.navigate("PublishedAds")}
          >
            <LinearGradient colors={["#F0FDF4", "#DCFCE7"]} style={styles.iconCircle}>
              <Ionicons name="rocket" size={28} color="#16A34A" />
            </LinearGradient>
            <Text style={[styles.actionLabel, { color: themeColors.text }]}>Published Ads</Text>
            <Text style={styles.actionDesc}>Live & Active</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Recent Activity</Text>
          <TouchableOpacity onPress={() => navigation.navigate("CreatedAds")}>
            <Text style={{ color: themeColors.primary, fontWeight: '600' }}>See all</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.feedList}>
          {recentAds.length === 0 ? (
            <EmptyRecentActivity navigation={navigation} themeColors={themeColors} />
          ) : (
            recentAds.map((ad) => (
              <FullWidthAdCard
                key={ad._id}
                item={{
                  title: ad.title,
                  type: ad.type,
                  status: ad.status === 'Published' ? 'active' : ad.status.toLowerCase(), // Maps backend status to UI
                  date: new Date(ad.createdAt || Date.now()).toLocaleDateString(),
                  color: ad.status === 'Published' ? '#D1FAE5' : (ad.status === 'Expired' ? '#FEE2E2' : '#C8E6FA')
                }}
                themeColors={themeColors}
                onPress={() => navigation.navigate(ad.status === 'Published' ? "PublishedAds" : "CreatedAds")}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 85 }]}
        onPress={() => navigation.navigate("CreateAd")}
      >
        <LinearGradient colors={["#FF6B00", "#FF3B30"]} style={styles.fabGradient}>
          <Ionicons name="add" size={32} color="#FFF" />
        </LinearGradient>
      </TouchableOpacity>

      {/* BOTTOM NAV */}
      <View style={[
        styles.bottomNav,
        {
          backgroundColor: themeColors.card,
          borderTopColor: themeColors.border ?? '#E2E8F0',
          paddingBottom: insets.bottom > 0 ? insets.bottom : 15
        }
      ]}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          const iconName = isActive ? item.icon.replace('-outline', '') : item.icon;

          return (
            <TouchableOpacity
              key={item.key}
              style={styles.navItem}
              onPress={() => handleTabPress(item.key as NavKey)}
            >
              <Ionicons
                name={iconName as any}
                size={24}
                color={isActive ? themeColors.primary : themeColors.subtext}
              />
              <Text style={[styles.navLabel, { color: isActive ? themeColors.primary : themeColors.subtext }]}>
                {item.label}
              </Text>
              {isActive && <View style={[styles.navIndicator, { backgroundColor: themeColors.primary }]} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default HomeScreen;

// ... styles remain the same ...

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingBottom: 25, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  headerTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
  headerLogo: { width: 38, height: 38, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.25)", justifyContent: "center", alignItems: "center" },
  logoK: { color: "#FFF", fontSize: 22, fontWeight: "900" },
  avatarBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.3)", justifyContent: "center", alignItems: "center", borderWidth: 1.5, borderColor: "#FFF" },
  avatarInitial: { color: "#FFF", fontWeight: "800", fontSize: 16 },

  notificationBtn: { padding: 5, position: 'relative' },
  badge: { position: 'absolute', top: 2, right: 2, backgroundColor: '#EF4444', width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: '#FF6B00' },
  badgeText: { color: '#FFF', fontSize: 9, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'flex-end', zIndex: 999 },
  notificationDropdown: { marginRight: 20, width: 280, borderRadius: 16, overflow: 'hidden', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10 },
  notificationHeader: { padding: 15, fontSize: 16, fontWeight: 'bold', borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  notificationItem: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1 },
  notificationTitle: { fontSize: 14, fontWeight: '600', marginBottom: 2 },

  greetingText: { color: "#FFF", fontSize: 28, fontWeight: "800", marginBottom: 4 },
  subGreeting: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontWeight: "500" },

  scrollArea: { flex: 1 },
  scrollContent: { paddingTop: 20 },

  actionGrid: { flexDirection: 'row', paddingHorizontal: 20, gap: 15, marginBottom: 25 },
  bigActionBtn: { flex: 1, borderRadius: 20, padding: 16, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  iconCircle: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  actionLabel: { fontSize: 15, fontWeight: '800', marginBottom: 2 },
  actionDesc: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },

  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: "800", letterSpacing: -0.5 },

  feedList: { paddingHorizontal: 20, gap: 12 },
  fullAdCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 18, elevation: 2 },
  adAccent: { width: 5, height: '80%', borderRadius: 3, marginRight: 12 },
  fullAdContent: { flex: 1 },
  fullAdHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  fullAdTitle: { fontSize: 15, fontWeight: '700' },
  miniBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  miniBadgeText: { fontSize: 9, fontWeight: '800' },
  fullAdFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  fullAdSub: { fontSize: 12, fontWeight: '500' },
  fullAdDate: { fontSize: 11 },

  fab: { position: "absolute", right: 20, width: 60, height: 60, borderRadius: 30, elevation: 8, zIndex: 100 },
  fabGradient: { flex: 1, borderRadius: 30, justifyContent: "center", alignItems: "center" },

  bottomNav: { position: "absolute", bottom: 0, width: '100%', flexDirection: "row", borderTopWidth: 1, paddingTop: 12, elevation: 20, zIndex: 10 },
  navItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  navLabel: { fontSize: 10, fontWeight: "700", marginTop: 4 },
  navIndicator: { position: "absolute", bottom: -2, width: 20, height: 3, borderRadius: 2 }
});

const logoStyles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    position: 'relative'
  },
  glowOuter: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFA94D',
    opacity: 0.9,
  },
  glowInner: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    opacity: 0.2,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 8,
  },
  logoImage: {
    width: 38,
    height: 38,
    borderRadius: 12,
    zIndex: 2,
  }
});

// ── HOME EMPTY STATE STYLES ───────────────────────────────────────────────
const homeEmptyStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    minHeight: 200,
  },
  illustrationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sparkle: {
    position: 'absolute',
  },
  sparkle1: {
    top: 5,
    right: 15,
    transform: [{ rotate: '15deg' }],
  },
  sparkle2: {
    top: 20,
    left: 10,
    transform: [{ rotate: '-20deg' }],
  },
  sparkle3: {
    bottom: 15,
    right: 8,
    transform: [{ rotate: '45deg' }],
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});