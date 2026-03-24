import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Dimensions,
  FlatList,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { ThemeContext } from './ThemeContext';
import API_BASE, { createAdvertisement, fetchCompanies } from './api';
import appJson from './app.json';
import LottieView from 'lottie-react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

// ── DRAFT SUCCESS ANIMATION COMPONENT ─────────────────────────────────────
const DraftSuccessAnimation = ({ visible, onComplete }: any) => {
  if (!visible) return null;

  return (
    <View style={successStyles.overlay}>
      <View style={successStyles.lottieContainer}>
        <LottieView
          source={require('./success.json')}
          autoPlay={true}
          loop={false}
          style={successStyles.lottie}
          onAnimationFinish={onComplete}
        />
      </View>

      <View style={successStyles.textContainer}>
        <Text style={successStyles.successText}>Ad Saved as Draft! 📁</Text>
        <Text style={successStyles.subText}>You can finish publishing it later.</Text>
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
const today = new Date();
const formattedDate = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getFullYear().toString().slice(-2)}`;

// ─────────────────────────────────────────────────────────────────────────────
// Step Dots
// ─────────────────────────────────────────────────────────────────────────────
function StepDots({ total = 3, current = 2, primary, border, subC }: { total?: number; current?: number; primary: string; border: string; subC: string }) {
  return (
    <View style={styles.stepRow}>
      {[1, 2, 3].map((n) => (
        <View key={n} style={styles.stepDotWrap}>
          <View style={[
            styles.stepDot,
            { backgroundColor: n <= current ? primary : border },
          ]}>
            {n < current ? (
              <Ionicons name="checkmark" size={14} color="#FFF" />
            ) : (
              <Text style={[styles.stepDotNum, { color: n === current ? '#FFF' : subC }]}>{n}</Text>
            )}
          </View>
          {n < total && <View style={[styles.stepLine, { backgroundColor: border }]} />}
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const ACTION_BUTTONS = [
  { label: 'Redirect', code: 'REDIRECT', icon: 'link-variant', description: 'Redirect to a URL' },
  { label: 'Dial', code: 'DIAL', icon: 'phone', description: 'Call a phone number' },
  { label: 'Whatsapp', code: 'WHATSAPP', icon: 'whatsapp', description: 'Send a WhatsApp message' },
  { label: 'Mail', code: 'MAIL', icon: 'email-outline', description: 'Send an email' },
  { label: 'Take Me To', code: 'TAKEMETO', icon: 'map-marker', description: 'Navigate to a place' },
];

const GOOGLE_API_KEY = appJson.expo.extra.googleMapsApiKey;
const { width } = Dimensions.get('window');

// ─────────────────────────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────────────────────────
export default function FinalDetailsScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { darkMode } = useContext(ThemeContext);

  // Form State
  const [companies, setCompanies] = useState<any[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [searchCompanyQuery, setSearchCompanyQuery] = useState('');
  const [isCompanyDropdownVisible, setIsCompanyDropdownVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDraftSuccess, setShowDraftSuccess] = useState(false);

  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const token = await AsyncStorage.getItem('session_token') || '';
        if (token) {
          const res = await fetchCompanies(token);
          if (res?.data?.success && Array.isArray(res.data.data)) {
            setCompanies(res.data.data);
            if (res.data.data.length > 0) {
              setSelectedCompanyId(res.data.data[0].uid);
              setSearchCompanyQuery(res.data.data[0].name);
            }
          }
        }
      } catch (e) {
        console.error("Failed to load companies:", e);
      }
    };
    loadCompanies();
  }, []);

  // Action Button State
  const [selectedActionCode, setSelectedActionCode] = useState('REDIRECT');
  const [actionLabel, setActionLabel] = useState('Visit Website');
  const [actionValue, setActionValue] = useState('');

  // Map States for TAKEMETO
  const [mapRegion, setMapRegion] = useState({
    latitude: 12.9716,
    longitude: 77.5946,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });
  const [selectedLocation, setSelectedLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [predictions, setPredictions] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Custom Text Section States
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');

  // Handle Returned Location from MapSelectionScreen
  useEffect(() => {
    if (route.params?.selectedLocation) {
      const { address, latitude, longitude } = route.params.selectedLocation;

      setSelectedActionCode('TAKEMETO');
      setActionLabel('Take Me To');

      setSearchQuery(address);
      setActionValue(address);

      setSelectedLocation({ latitude, longitude });
      setMapRegion({
        latitude,
        longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    }
  }, [route.params?.selectedLocation]);

  // Theme Tokens
  const bg = darkMode ? '#05070d' : '#F8FAFC';
  const cardBg = darkMode ? '#101524' : '#FFFFFF';
  const inputBg = darkMode ? '#05070d' : '#F1F5F9';
  const border = darkMode ? '#2A3050' : '#E2E8F0';
  const titleC = darkMode ? '#F0F4FF' : '#0F172A';
  const subC = darkMode ? '#8A93B0' : '#64748B';
  const primary = '#FF6B00';
  const btnBg = '#FF6B00';
  const inputText = darkMode ? '#F0F4FF' : '#0F172A';

  const submitAdFlow = async (): Promise<string | null> => {
    console.log("🚀 Starting submitAdFlow...");
    const jwtToken = await AsyncStorage.getItem('session_token') || '';

    console.log("📍 Params from route:", route.params);
    const { title, description, adType, media, thumbnail } = route.params || {};

    const typeMap: Record<string, string> = {
      'Text': 'fa2d8d92-bfd7-48af-aad1-8a55c84d436d',
      'Video': 'f91cf072-c131-48f5-ae1b-3bd9434e47ac',
      'Banner': '6707daa0-7efa-4ccd-990d-a97cdb4f0dc7',
    };
    const mappedAdType = typeMap[adType] || 'fa2d8d92-bfd7-48af-aad1-8a55c84d436d';

    const uploadedMediaUids: string[] = Array.isArray(media) ? media : (media && adType !== 'Video' ? [media] : []);
    const videoLinkUid: string | null = adType === 'Video' ? (media || null) : null;
    const finalThumbnailUid = thumbnail || "363e8fe9-7956-479d-baca-42f51fe876bd";

    const ctaMap: Record<string, string> = {
      'REDIRECT': 'f9360ea0-6eb0-4206-9496-164ffe50437a',
      'DIAL': '725336d4-c052-46e6-a97c-0d3e8d7dfe44',
      'WHATSAPP': '1fbc903d-4e08-41ff-bff7-6ad865c6ac69',
      'MAIL': '435cc0ec-42ac-451a-9e7b-d40d814a5e9f',
      'TAKEMETO': '2deba5ba-b81b-47d3-afa2-0c9cceaadbd2',
    };
    const ctaMappedId = ctaMap[selectedActionCode] || 'f9360ea0-6eb0-4206-9496-164ffe50437a';

    const ctaAction = selectedActionCode === 'TAKEMETO' && selectedLocation ? {
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
      shareLink: `https://www.google.com/maps?q=${selectedLocation.latitude},${selectedLocation.longitude}&z=15`,
    } : actionValue;

    let contentData: any = {};
    if (adType === 'Video') {
      contentData = { videoType: 'VIDEO', videoLink: videoLinkUid };
    } else if (adType === 'Banner') {
      contentData = { banners: uploadedMediaUids };
    } else {
      contentData = { simpleTextFile: null, AdText: description || "" };
    }

    const advertisementData = {
      title,
      description,
      adType: mappedAdType,
      thumbnail: finalThumbnailUid,
      company: selectedCompanyId,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
      cta: {
        ctaType: "Button",
        buttons: [{
          ctaId: ctaMappedId,
          content: {
            label: actionLabel,
            buttonType: "Button",
            action: ctaAction,
            style: {
              icon: "open_in_browser",
              backgroundColor: "#004369",
              textColor: "#ffffff"
            }
          }
        }]
      },
      customTextSection: [{
        title: customTitle || title || "Ad Title",
        description: customDesc || description || "Ad Description"
      }],
      content: contentData
    };

    const advRes = await createAdvertisement(advertisementData, jwtToken);
    if (!advRes?.data?.success) {
      throw new Error(advRes?.data?.message || 'Failed to create advertisement');
    }

    return advRes.data.data.uid;
  };

  const handleManualSave = async () => {
    if (!selectedCompanyId) {
      Alert.alert('Missing Info', 'Please select a company to save a draft.');
      return;
    }

    if ((selectedActionCode === 'DIAL' || selectedActionCode === 'WHATSAPP') && actionValue.length !== 10) {
      Alert.alert('Invalid Number', 'Please enter a valid 10-digit number.');
      return;
    }

    console.log("💾 handleManualSave triggered");
    setLoading(true);
    try {
      const adId = await submitAdFlow();
      console.log("✅ Ad ID created (Save):", adId);
      if (adId) {
        setShowDraftSuccess(true);
      }
    } catch (error: any) {
      console.log("Error during save data:", error);
      Alert.alert('Error', error.message || 'Failed to save ad.');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (!selectedCompanyId) {
      Alert.alert('Missing Info', 'Please select a company.');
      return;
    }

    if ((selectedActionCode === 'DIAL' || selectedActionCode === 'WHATSAPP') && actionValue.length !== 10) {
      Alert.alert('Invalid Number', 'Please enter a valid 10-digit number.');
      return;
    }

    console.log("➡️ handleNext triggered");
    setLoading(true);
    try {
      const adId = await submitAdFlow();
      console.log("✅ Ad ID created (Next):", adId);
      if (adId) {
        navigation.navigate('AdPublish', {
          ...route.params,
          adId,
          selectedLocation: selectedLocation ? {
            address: actionValue || "Selected Target",
            latitude: selectedLocation.latitude,
            longitude: selectedLocation.longitude,
            radius: 1500
          } : null
        });
      }
    } catch (error: any) {
      console.log("Error in handleNext:", error);
      Alert.alert('Error', error.message || 'Failed to process ad.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={bg} />

      <DraftSuccessAnimation
        visible={showDraftSuccess}
        onComplete={() => {
          setTimeout(() => {
            setShowDraftSuccess(false);
            navigation.navigate('CreatedAds');
          }, 300);
        }}
      />

      <View style={[styles.header, { paddingTop: insets.top + 10, borderBottomColor: border }]}>
        <TouchableOpacity onPress={() => navigation?.goBack()} style={[styles.backBtn, { borderColor: border, backgroundColor: cardBg }]}>
          <Ionicons name="chevron-back" size={22} color={titleC} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>Create Ad</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={styles.scrollContent}
        enableOnAndroid={true}
        extraScrollHeight={20}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor: border }]}>
          <Ionicons name="calendar-outline" size={20} color={primary} />
          <Text style={[styles.infoText, { color: titleC }]}>
            Created Date: <Text style={{ fontWeight: '800' }}>{formattedDate}</Text>
          </Text>
        </View>

        <Text style={[styles.sectionHeading, { color: titleC }]}>Final Details</Text>
        <Text style={[styles.subtext, { color: subC }]}>Provide contact and target location info</Text>

        {/* ── COMPANY SECTION ── */}
        <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border }]}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="business-outline" size={20} color={primary} />
            <Text style={[styles.sectionTitle, { color: titleC }]}>Company</Text>
          </View>
          <Text style={[styles.subtext, { color: subC, marginBottom: 12 }]}>Choose a company for this ad</Text>

          <View style={{ zIndex: 10, position: 'relative' }}>
            <View style={[styles.inputContainer, {
              backgroundColor: inputBg,
              borderColor: isCompanyDropdownVisible ? primary : border,
              marginBottom: isCompanyDropdownVisible ? 0 : 16
            }]}>
              <Ionicons name="search-outline" size={18} color={subC} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: inputText }]}
                placeholder="Search for a company..."
                placeholderTextColor={subC}
                value={searchCompanyQuery}
                onFocus={() => setIsCompanyDropdownVisible(true)}
                onChangeText={(text) => {
                  setSearchCompanyQuery(text);
                  setIsCompanyDropdownVisible(true);
                }}
              />
              {searchCompanyQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSearchCompanyQuery('');
                    setIsCompanyDropdownVisible(true);
                    setSelectedCompanyId('');
                  }}
                  style={{ padding: 4 }}
                >
                  <Ionicons name="close-circle" size={18} color={subC} />
                </TouchableOpacity>
              )}
            </View>

            {isCompanyDropdownVisible && (
              <View style={[styles.predictionsList, { backgroundColor: cardBg, borderColor: border, marginTop: 4 }]}>
                <ScrollView nestedScrollEnabled={true} style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled">
                  {companies
                    .filter(c => c.name.toLowerCase().includes(searchCompanyQuery.toLowerCase()))
                    .map((item) => (
                      <TouchableOpacity
                        key={item.uid}
                        style={[styles.predictionItem, {
                          borderBottomColor: border,
                          backgroundColor: selectedCompanyId === item.uid ? inputBg : 'transparent'
                        }]}
                        onPress={() => {
                          setSelectedCompanyId(item.uid);
                          setSearchCompanyQuery(item.name);
                          setIsCompanyDropdownVisible(false);
                          Keyboard.dismiss();
                        }}
                      >
                        {item.companyLogo?.url ? (
                          <Image
                            source={{ uri: item.companyLogo.url }}
                            style={{ width: 36, height: 36, borderRadius: 8, marginRight: 4, backgroundColor: inputBg }}
                            resizeMode="cover"
                          />
                        ) : (
                          <Ionicons name="business" size={18} color={selectedCompanyId === item.uid ? primary : subC} />
                        )}
                        {/* ✅ FIXED: Company name restored here */}
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.predictionText, { color: titleC }]}>{item.name}</Text>
                        </View>
                        {selectedCompanyId === item.uid && (
                          <Ionicons name="checkmark" size={18} color={primary} />
                        )}
                      </TouchableOpacity>
                    ))}
                  {companies.filter(c => c.name.toLowerCase().includes(searchCompanyQuery.toLowerCase())).length === 0 && (
                    <View style={{ padding: 16, alignItems: 'center' }}>
                      <Text style={{ color: subC }}>No companies found</Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            )}
          </View>
        </View>

        {/* ── ACTION BUTTON SECTION ── */}
        <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border, marginTop: 16 }]}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="flash-outline" size={20} color={primary} />
            <Text style={[styles.sectionTitle, { color: titleC }]}>Action Button</Text>
          </View>
          <Text style={[styles.subtext, { color: subC, marginBottom: 12 }]}>Choose how customers interact with your ad</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.actionSelectorScroll}>
            {ACTION_BUTTONS.map((btn) => {
              const isActive = selectedActionCode === btn.code;
              return (
                <TouchableOpacity
                  key={btn.code}
                  onPress={() => {
                    setSelectedActionCode(btn.code);
                    setActionLabel(btn.label);
                    if (btn.code !== 'TAKEMETO') {
                      setActionValue('');
                    } else {
                      setActionValue(searchQuery);
                    }
                  }}
                  style={[
                    styles.actionTypeBtn,
                    { backgroundColor: isActive ? primary : inputBg, borderColor: isActive ? primary : border }
                  ]}
                >
                  <MaterialCommunityIcons name={btn.icon as any} size={20} color={isActive ? '#FFF' : subC} />
                  <Text style={[styles.actionTypeBtnText, { color: isActive ? '#FFF' : titleC }]}>{btn.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={styles.fieldLabel}>Button Label</Text>
          <View style={[styles.inputContainer, { backgroundColor: inputBg, borderColor: border }]}>
            <Ionicons name="text-outline" size={18} color={subC} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: inputText }]}
              placeholder="e.g. Visit Website, Call Now"
              placeholderTextColor={subC}
              value={actionLabel}
              onChangeText={setActionLabel}
            />
          </View>

          <Text style={styles.fieldLabel}>
            {selectedActionCode === 'REDIRECT' ? 'Website URL' :
              selectedActionCode === 'DIAL' ? 'Phone Number' :
                selectedActionCode === 'WHATSAPP' ? 'WhatsApp Number' :
                  selectedActionCode === 'MAIL' ? 'Email Address' :
                    'Target Location'}
          </Text>
          <View style={[styles.inputContainer, { backgroundColor: inputBg, borderColor: border }]}>
            <Ionicons
              name={
                selectedActionCode === 'REDIRECT' ? 'link-outline' :
                  selectedActionCode === 'DIAL' ? 'call-outline' :
                    selectedActionCode === 'WHATSAPP' ? 'logo-whatsapp' :
                      selectedActionCode === 'MAIL' ? 'mail-outline' :
                        'location-outline'
              }
              size={18}
              color={selectedActionCode === 'WHATSAPP' ? '#25D366' : subC}
              style={styles.inputIcon}
            />
            <TextInput
              style={[styles.input, { color: inputText }]}
              placeholder={
                selectedActionCode === 'REDIRECT' ? 'https://example.com' :
                  selectedActionCode === 'DIAL' ? 'Phone number' :
                    selectedActionCode === 'WHATSAPP' ? 'WhatsApp number' :
                      selectedActionCode === 'MAIL' ? 'Email address' :
                        'Search for a place...'
              }
              placeholderTextColor={subC}
              keyboardType={
                selectedActionCode === 'DIAL' || selectedActionCode === 'WHATSAPP' ? 'phone-pad' :
                  selectedActionCode === 'MAIL' ? 'email-address' : 'default'
              }
              maxLength={
                selectedActionCode === 'DIAL' || selectedActionCode === 'WHATSAPP' ? 10 : undefined
              }
              value={selectedActionCode === 'TAKEMETO' ? searchQuery : actionValue}
              onChangeText={(text) => {
                if (selectedActionCode === 'DIAL' || selectedActionCode === 'WHATSAPP') {
                  setActionValue(text.replace(/[^0-9]/g, ''));
                } else {
                  setActionValue(text);
                }
              }}
              onFocus={() => {
                if (selectedActionCode === 'TAKEMETO') {
                  navigation.navigate('MapSelection', {
                    ...route.params,        // ← pass everything through
                    hideRadius: true,
                    returnTo: 'AdUserDetails'
                  });
                  Keyboard.dismiss();
                }
              }}
            />
            {searchLoading && <ActivityIndicator size="small" color={primary} />}
          </View>

          {selectedActionCode === 'TAKEMETO' && (
            <TouchableOpacity
              style={[styles.mapContainer, { borderColor: border }]}
              onPress={() => {
                navigation.navigate('MapSelection', {
                  ...route.params,        // ← pass everything through
                  hideRadius: true,
                  returnTo: 'AdUserDetails'
                });
              }}
            >
              <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                region={mapRegion}
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
                toolbarEnabled={false}
              >
                {selectedLocation && <Marker coordinate={selectedLocation} />}
              </MapView>
              <View style={[styles.mapOverlay, { backgroundColor: 'rgba(255,107,0,0.8)' }]}>
                <Text style={styles.mapHint}>Tap to view full map</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Custom Text Section ── */}
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="text-outline" size={20} color={primary} />
            <Text style={[styles.sectionTitle, { color: titleC }]}>Custom Text Section</Text>
          </View>

          <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border, marginTop: 8 }]}>
            <Text style={[styles.fieldLabel, { color: subC, marginTop: 0 }]}>Custom Section Title</Text>
            <View style={[styles.inputContainer, { backgroundColor: bg, borderColor: border, marginBottom: 16 }]}>
              <TextInput
                style={[styles.input, { color: inputText }]}
                placeholder="e.g. About our services"
                placeholderTextColor={subC}
                value={customTitle}
                onChangeText={setCustomTitle}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: subC, marginTop: 4 }]}>Custom Section Description</Text>
            <View style={[styles.inputContainer, { backgroundColor: bg, borderColor: border, height: 100, alignItems: 'flex-start', paddingTop: 8 }]}>
              <TextInput
                style={[styles.input, { color: inputText, textAlignVertical: 'top' }]}
                placeholder="Details of the section..."
                placeholderTextColor={subC}
                multiline
                value={customDesc}
                onChangeText={setCustomDesc}
              />
            </View>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { backgroundColor: cardBg, borderTopColor: border, paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity
          style={[styles.draftBtn, { borderColor: border }, loading && { opacity: 0.6 }]}
          onPress={handleManualSave}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator size="small" color={titleC} />
            : <Text style={[styles.draftBtnText, { color: titleC }]}>Save Ad</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.publishBtn, { backgroundColor: btnBg }, loading && { opacity: 0.6 }]}
          onPress={handleNext}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#FFF" />
            : <>
              <Text style={styles.publishBtnText}>Next</Text>
              <Ionicons name="arrow-forward-outline" size={20} color="#FFF" style={{ marginLeft: 8 }} />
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
  backBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  centeredSteps: { alignItems: 'center', marginTop: 10, marginBottom: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  stepDotWrap: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepDotNum: { fontSize: 12, fontWeight: '800' },
  stepLine: { width: 28, height: 2, marginHorizontal: 4, borderRadius: 1 },
  stepLabel: { fontSize: 13, fontWeight: '700', letterSpacing: 0.3 },
  scrollContent: { padding: 20 },
  infoCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 20, gap: 10 },
  infoText: { fontSize: 14, fontWeight: '500' },
  sectionHeading: { fontSize: 26, fontWeight: '800', marginBottom: 4 },
  subtext: { fontSize: 14, marginBottom: 20 },
  contentCard: { padding: 18, borderRadius: 20, borderWidth: 1 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', color: '#64748B' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1.5, marginBottom: 16, paddingHorizontal: 12 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 12, fontSize: 14 },
  locationPreview: { height: 140, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  addressBox: { alignItems: 'center', paddingHorizontal: 20 },
  addressText: { fontSize: 13, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  coordText: { fontSize: 11 },
  gpsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 12 },
  gpsBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', paddingHorizontal: 20, paddingTop: 16, borderTopWidth: 1, gap: 12 },
  draftBtn: { flex: 1, height: 54, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  draftBtnText: { fontSize: 15, fontWeight: '800' },
  publishBtn: { flex: 1.5, height: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  publishBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  actionSelectorScroll: { marginBottom: 16 },
  actionTypeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    marginRight: 10,
    gap: 8,
  },
  actionTypeBtnText: { fontSize: 13, fontWeight: '800' },
  mapContainer: { height: 200, borderRadius: 16, overflow: 'hidden', borderWidth: 1, marginTop: 10 },
  map: { width: '100%', height: '100%' },
  mapOverlay: { position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  mapHint: { color: '#FFF', fontSize: 10, fontWeight: '600' },
  predictionsList: { borderRadius: 12, borderWidth: 1, marginBottom: 10, maxHeight: 180, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  predictionItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, gap: 10 },
  predictionText: { fontSize: 13, flex: 1, fontWeight: '500' },
});

const successStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  lottieContainer: {
    width: 250, height: 250,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottie: { width: 250, height: 250 },
  textContainer: {
    position: 'absolute',
    bottom: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successText: {
    fontSize: 22, fontWeight: '900',
    color: '#FFFFFF', marginBottom: 8,
    textAlign: 'center',
  },
  subText: {
    fontSize: 16, color: '#E2E8F0',
    textAlign: 'center',
  },
});