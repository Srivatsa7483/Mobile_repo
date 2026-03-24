import React, { useContext } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './ThemeContext';
import { fetchAdvertisements } from './api';

const { width } = Dimensions.get('window');

// ─────────────────────────────────────────────
// ─────────────────────────────────────────────

function DraftAdCard({ ad, theme, primary, border, onPress }: any) {
  const player = ad.adType === 'Video' ? useVideoPlayer(ad.uri) : null;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.card, borderColor: border }]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.mediaContainer}>
        {ad.adType === 'Video' ? (
          <VideoView style={styles.video} player={player} contentFit="cover" />
        ) : (
          <Image source={{ uri: ad.uri }} style={styles.image} />
        )}
        <View style={[styles.typeBadge, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          <Text style={styles.typeText}>{ad.adType.toUpperCase()}</Text>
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

        <Text style={[styles.desc, { color: theme.subtext }]} numberOfLines={2}>
          {ad.description}
        </Text>

        <View style={[styles.divider, { backgroundColor: border }]} />
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={14} color={primary} />
            <Text style={[styles.metaText, { color: theme.subtext }]}>Created: {ad.createdDate}</Text>
          </View>
          <View style={styles.actionPrompt}>
            <Text style={[styles.metaText, { color: primary, fontWeight: '700' }]}>Publish</Text>
            <Ionicons name="chevron-forward" size={14} color={primary} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function PublishAdSelectScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { darkMode } = useContext(ThemeContext);
  const [ads, setAds] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchAds = async () => {
      try {
        const token = await AsyncStorage.getItem('session_token');
        if (!token) return;

        const res = await fetchAdvertisements(token);
        if (res?.data?.success && Array.isArray(res.data.data)) {
          const drafts = res.data.data.map((item: any) => {
            let typeLabel = 'Ad';
            if (item.adType?.name) {
               typeLabel = `${item.adType.name} Ad`;
               if (item.adType.name === 'Text') typeLabel = 'Simple Text Ad';
            }

            return {
              _id: item._id, 
              uid: item.uid, 
              title: item.title || 'Untitled Ad',
              description: item.description || '',
              type: typeLabel,
              status: 'Draft', 
              createdAt: item.createdAt,
              mediaUrls: [item.thumbnail?.url || 'https://via.placeholder.com/300?text=No+Thumbnail']
            };
          });

          setAds(drafts.reverse()); 
        }
      } catch (error) {
        console.error('Fetch ads error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAds();
  }, []);

  // Theme Tokens
  const bg = darkMode ? '#05070d' : '#F8FAFC';
  const cardBg = darkMode ? '#101524' : '#FFFFFF';
  const border = darkMode ? '#2A3050' : '#E2E8F0';
  const titleC = darkMode ? '#F0F4FF' : '#0F172A';
  const subC = darkMode ? '#8A93B0' : '#64748B';
  const primary = '#FF6B00';

  const themeColors = { card: cardBg, text: titleC, subtext: subC };

  const handleSelectDraft = (ad: any) => {
    // Navigate directly to Step 3 of 3 (AdPublishScreen)
    navigation.navigate('AdPublish', { selectedAd: ad });
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      <View style={[styles.header, { paddingTop: insets.top + 10, borderBottomColor: border, backgroundColor: cardBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={titleC} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>Created Ads (Drafts)</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introHeader}>
          <Text style={[styles.sectionHeading, { color: titleC }]}>Continue Campaign</Text>
          <Text style={[styles.subtext, { color: subC }]}>Select a draft to set target location and publish</Text>
        </View>

        {loading ? (
          <View style={{ marginTop: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={primary} />
          </View>
        ) : ads.length === 0 ? (
          <View style={{ marginTop: 40, alignItems: 'center' }}>
            <Ionicons name="documents-outline" size={48} color={subC} />
            <Text style={{ color: titleC, fontSize: 16, marginTop: 12, fontWeight: '600' }}>No drafts available.</Text>
          </View>
        ) : (
          ads.map((ad) => (
            <DraftAdCard
              key={ad._id}
              ad={ad}
              theme={themeColors}
              primary={primary}
              border={border}
              onPress={() => handleSelectDraft(ad)}
            />
          ))
        )}

        {/* Quick Spacer */}
        <View style={{ height: 800 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', borderColor: '#E2E8F0' },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  scrollContent: { padding: 20 },
  introHeader: { marginBottom: 24 },
  sectionHeading: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  subtext: { fontSize: 14, marginTop: 4 },
  card: { borderRadius: 24, borderWidth: 1, marginBottom: 20, overflow: 'hidden', elevation: 3 },
  mediaContainer: { width: '100%', height: 160, position: 'relative' },
  image: { width: '100%', height: '100%' },
  video: { width: '100%', height: '100%' },
  typeBadge: { position: 'absolute', top: 12, left: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  typeText: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  cardInfo: { padding: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 17, fontWeight: '800', flex: 1, marginRight: 10 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  statusText: { fontSize: 11, fontWeight: '800' },
  desc: { fontSize: 13, lineHeight: 18, marginBottom: 14 },
  divider: { height: 1, width: '100%', marginBottom: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600' },
  actionPrompt: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});