/**
 * CreateNewAdScreen.tsx — Keliri-II Dark Theme
 * Hero banner fills the empty top space; layout matches Login/Register/AdDetail/Home
 */

import React, { useState, useContext, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Animated,
  ScrollView,
  Dimensions,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'; // Professional Icons
import { ThemeContext } from './ThemeContext';

const { width } = Dimensions.get('window');

// ─────────────────────────────────────────────
//  AD TYPES (Updated with professional icons)
// ─────────────────────────────────────────────
const AD_TYPES = [
  {
    key: 'image',
    title: 'Image Ad',
    description: 'Single high-quality visual banner for your campaign.',
    iconName: 'image-outline',
    library: 'Ionicons',
    target: 'ImageAd',
    accentLight: '#C8E6FA',
    accentDark: '#1A2D45',
    accentBorderDark: '#2A4A6A',
  },
  {
    key: 'banner',
    title: 'Banner Ad',
    description: 'Carousel campaign with up to 4 high-impact images.',
    iconName: 'view-carousel-outline',
    library: 'MaterialCommunityIcons',
    target: 'BannerAd',
    accentLight: '#EDE9FE',
    accentDark: '#1E1A35',
    accentBorderDark: '#3A2F60',
  },
  {
    key: 'video',
    title: 'Video Ad',
    description: 'Engaging motion content for social feeds and sites.',
    iconName: 'play-circle-outline',
    library: 'Ionicons',
    target: 'VideoAd',
    accentLight: '#FFD6CC',
    accentDark: '#2A1A15',
    accentBorderDark: '#5A2A20',
  },

];

// ─────────────────────────────────────────────
//  HERO BANNER
// ─────────────────────────────────────────────
function HeroBanner({ darkMode }: { darkMode: boolean }) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -8, duration: 1800, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1400, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const gradStart = darkMode ? '#101524' : '#FFF4ED';
  const gradEnd = darkMode ? '#05070d' : '#FFEDD5';
  const ringColor = darkMode ? '#FF6B0012' : '#FF6B0010';
  const ring2 = darkMode ? '#FF6B0007' : '#FF6B0006';
  const cardC1 = darkMode ? '#101524' : '#FFFFFF';
  const cardC2 = darkMode ? '#182036' : '#FFF8F2';
  const textC = darkMode ? '#FF8F3D' : '#FF6B00';
  const subC = darkMode ? '#2A3A5A' : '#CBD5E1';

  return (
    <LinearGradient colors={[gradStart, gradEnd]} style={styles.hero}>
      <Animated.View style={[styles.ring1, { backgroundColor: ringColor, transform: [{ scale: pulseAnim }] }]} />
      <View style={[styles.ring2, { backgroundColor: ring2 }]} />

      <Animated.View style={[styles.heroIllustration, { transform: [{ translateY: floatAnim }] }]}>
        <View style={[styles.phoneFrame, { backgroundColor: cardC1, borderColor: darkMode ? '#2A3050' : '#FFEDD5' }]}>
          <View style={[styles.phoneBanner, { backgroundColor: darkMode ? '#FF6B00' : '#FF6B00' }]}>
            <Ionicons name="radio-outline" size={14} color="#FFF" style={{ marginRight: 6 }} />
            <Text style={styles.phoneBannerText}>KELIRI AD</Text>
          </View>
          <View style={styles.phoneBody}>
            <View style={[styles.phoneLine, { backgroundColor: subC, width: '75%' }]} />
            <View style={[styles.phoneLine, { backgroundColor: subC, width: '55%' }]} />
            <View style={[styles.phoneBtn, { backgroundColor: darkMode ? '#FF6B0033' : '#FFEDD5' }]}>
              <Text style={[styles.phoneBtnText, { color: textC }]}>GO LOCAL</Text>
              <Ionicons name="arrow-forward" size={10} color={textC} style={{ marginLeft: 4 }} />
            </View>
          </View>
        </View>

        <View style={[styles.badge1, { backgroundColor: darkMode ? '#0D2A1A' : '#DCFCE7' }]}>
          <Ionicons name="checkmark-circle" size={12} color="#22C55E" style={{ marginRight: 4 }} />
          <Text style={styles.badge1Text}>Published</Text>
        </View>

        <View style={[styles.badge2, { backgroundColor: darkMode ? '#2A1E0D' : '#FEF3C7' }]}>
          <Ionicons name="location" size={12} color="#F59E0B" style={{ marginRight: 4 }} />
          <Text style={styles.badge2Text}>Geo-targeted</Text>
        </View>

        <View style={[styles.statPill, { backgroundColor: cardC2, borderColor: darkMode ? '#2A3050' : '#FFEDD5' }]}>
          <Ionicons name="eye-outline" size={12} color={textC} style={{ marginRight: 4 }} />
          <Text style={[styles.statPillText, { color: textC }]}>2.4k views</Text>
        </View>
      </Animated.View>
    </LinearGradient>
  );
}

// ─────────────────────────────────────────────
//  ANIMATED AD TYPE CARD
// ─────────────────────────────────────────────
function AdTypeCard({
  item, isSelected, onPress, index, darkMode, colors,
}: {
  item: typeof AD_TYPES[0];
  isSelected: boolean;
  onPress: () => void;
  index: number;
  darkMode: boolean;
  colors: any;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, delay: 200 + index * 90, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 350, delay: 200 + index * 90, useNativeDriver: true }),
    ]).start();
  }, []);

  const handlePressIn = () => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
  const handlePressOut = () => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();

  const cardBg = darkMode
    ? (isSelected ? item.accentDark : '#141929')
    : (isSelected ? item.accentLight + 'CC' : colors.card);
  const cardBorder = darkMode
    ? (isSelected ? item.accentBorderDark : '#2A3050')
    : (isSelected ? colors.primary : 'transparent');
  const iconBg = darkMode
    ? (isSelected ? item.accentBorderDark : '#1E2740')
    : (isSelected ? colors.primary + '18' : '#F1F5F9');

  const iconColor = darkMode ? (isSelected ? '#FF8F3D' : '#8AACDF') : colors.primary;

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.adCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
          {item.library === 'Ionicons' ? (
            <Ionicons name={item.iconName as any} size={26} color={iconColor} />
          ) : (
            <MaterialCommunityIcons name={item.iconName as any} size={26} color={iconColor} />
          )}
        </View>
        <View style={styles.cardText}>
          <Text style={[styles.cardTitle, { color: darkMode ? '#D0DFFF' : colors.text }]}>{item.title}</Text>
          <Text style={[styles.cardDesc, { color: darkMode ? '#4A5A7A' : colors.subtext }]}>{item.description}</Text>
        </View>
        <View style={[
          styles.selectionRing,
          {
            borderColor: isSelected ? (darkMode ? '#FF8F3D' : colors.primary) : (darkMode ? '#2A3050' : '#CBD5E1'),
            backgroundColor: isSelected ? (darkMode ? '#FF8F3D' : colors.primary) : 'transparent',
          },
        ]}>
          {isSelected && <Ionicons name="checkmark" size={14} color="#FFF" />}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────
//  MAIN SCREEN
// ─────────────────────────────────────────────
export default function CreateNewAdScreen({ navigation }: any) {
  const [selected, setSelected] = useState('image');
  const { colors, darkMode } = useContext(ThemeContext);

  const bg = darkMode ? '#0D1120' : colors.background;
  const cardBg = darkMode ? '#141929' : colors.card;
  const border = darkMode ? '#1A2240' : '#E2E8F0';
  const titleC = darkMode ? '#D0DFFF' : colors.text;
  const subC = darkMode ? '#4A5A7A' : colors.subtext;
  const btnBg = darkMode ? '#FF6B00' : colors.primary;
  const btnShadow = darkMode ? '#FF8F3D' : colors.primary;

  const handleNext = () => {
    const t = AD_TYPES.find(t => t.key === selected);
    if (t) navigation?.navigate(t.target);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['top', 'bottom']}>
      <StatusBar
        backgroundColor={darkMode ? '#0D1120' : '#FFFFFF'}
        barStyle={darkMode ? 'light-content' : 'dark-content'}
      />

      {/* ── Header ── */}
      <View style={[styles.header, { backgroundColor: cardBg, borderBottomColor: border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: darkMode ? '#0D1120' : '#F1F5F9', borderColor: border }]}
          onPress={() => navigation?.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={darkMode ? '#8AACDF' : colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>Create New Ad</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        enableOnAndroid={true}
        extraScrollHeight={20}
      >
        <HeroBanner darkMode={darkMode} />

        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: titleC }]}>Choose ad format</Text>
          <Text style={[styles.subtitle, { color: subC }]}>
            Select the best format for your marketing goals.
          </Text>
        </View>

        <View style={styles.cardList}>
          {AD_TYPES.map((item, index) => (
            <AdTypeCard
              key={item.key}
              item={item}
              index={index}
              isSelected={selected === item.key}
              onPress={() => setSelected(item.key)}
              darkMode={darkMode}
              colors={colors}
            />
          ))}
        </View>
      </KeyboardAwareScrollView>

      {/* ── Footer ── */}
      <View style={[styles.footer, { backgroundColor: cardBg, borderTopColor: border }]}>
        <TouchableOpacity
          style={[styles.continueBtn, { backgroundColor: btnBg, shadowColor: btnShadow }]}
          onPress={handleNext}
          activeOpacity={0.85}
        >
          <Text style={styles.continueBtnText}>CONTINUE</Text>
          <Ionicons name="arrow-forward" size={18} color="#E8F4FF" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
//  STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  scrollContent: { paddingBottom: 16 },
  hero: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  ring1: {
    position: 'absolute',
    width: 260, height: 260, borderRadius: 130,
  },
  ring2: {
    position: 'absolute',
    width: 180, height: 180, borderRadius: 90,
  },
  heroIllustration: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: width,
    height: 200,
  },
  phoneFrame: {
    width: 148, height: 130,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  phoneBanner: {
    paddingHorizontal: 10, paddingVertical: 7,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  phoneBannerText: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  phoneBody: { flex: 1, padding: 10, gap: 6, justifyContent: 'center' },
  phoneLine: { height: 7, borderRadius: 4 },
  phoneBtn: { marginTop: 4, borderRadius: 6, paddingVertical: 5, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  phoneBtnText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  badge1: {
    position: 'absolute',
    top: 18, right: width / 2 - 110,
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
    elevation: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge1Text: { fontSize: 11, fontWeight: '700', color: '#22C55E' },
  badge2: {
    position: 'absolute',
    bottom: 22, left: width / 2 - 120,
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
    elevation: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge2Text: { fontSize: 11, fontWeight: '700', color: '#F59E0B' },
  statPill: {
    position: 'absolute',
    top: 22, left: width / 2 - 128,
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, elevation: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statPillText: { fontSize: 11, fontWeight: '700' },
  titleBlock: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 16 },
  title: { fontSize: 24, fontWeight: '900', letterSpacing: -0.3, marginBottom: 5 },
  subtitle: { fontSize: 14, lineHeight: 20 },
  cardList: { paddingHorizontal: 20, gap: 12 },
  adCard: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 18, padding: 16, borderWidth: 1.5,
  },
  iconBox: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 3 },
  cardDesc: { fontSize: 12, lineHeight: 17 },
  selectionRing: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  footer: { paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1 },
  continueBtn: {
    height: 54, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  continueBtnText: { color: '#E8F4FF', fontSize: 15, fontWeight: '800', letterSpacing: 1 },
});