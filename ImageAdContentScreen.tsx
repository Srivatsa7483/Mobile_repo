import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Image,
  Platform,
  Keyboard,
  StatusBar,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { uploadMedia } from './api';

export default function ImageAdContentScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { colors, darkMode } = useContext(ThemeContext);
  const [imageData, setImageData] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailAsset, setThumbnailAsset] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  // ── Dark-aware tokens ──────────────────────────────
  const bg = darkMode ? '#05070d' : '#F8FAFC';
  const cardBg = darkMode ? '#101524' : '#FFFFFF';
  const inputBg = darkMode ? '#05070d' : '#F1F5F9';
  const border = darkMode ? '#2A3050' : '#E2E8F0';
  const titleC = darkMode ? '#F0F4FF' : '#0F172A';
  const subC = darkMode ? '#8A93B0' : '#64748B';
  const primary = '#FF6B00';
  const btnBg = '#FF6B00';
  const inputText = darkMode ? '#F0F4FF' : '#0F172A';
  const placeholder = darkMode ? '#8A93B0' : '#94A3B8';
  const badgeBg = darkMode ? '#FF6B0015' : '#FF6B0015';
  const badgeText = '#FF6B00';
  const removeC = darkMode ? '#EF4444' : '#DC2626';

  const pickThumbnail = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('Permission required'); return; }

    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });

    if (!result.canceled) {
      const asset = result.assets[0];
      setThumbnailAsset({
        uri: asset.uri,
        fileName: asset.fileName ?? 'thumbnail.jpg',
        fileSize: asset.fileSize ?? 0,
        type: asset.mimeType ?? 'image/jpeg',
      });
    }
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('Permission required'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled) {
      const asset = result.assets[0];
      setImageData({
        uri: asset.uri,
        type: asset.mimeType || 'Unknown',
        size: asset.fileSize ? (asset.fileSize / (1024 * 1024)).toFixed(2) + ' MB' : 'Unknown',
      });
    }
  };

  const handleNext = async () => {
    if ((route.params?.key !== 'text' && !imageData) || !thumbnailAsset || !title || !description) { Alert.alert('Please complete all fields including a thumbnail'); return; }
    
    setLoading(true);
    try {
      const jwtToken = await AsyncStorage.getItem('session_token') || '';
      let uploadedMediaUid = null;
      
      if (route.params?.key !== 'text' && imageData) {
        const uploadRes = await uploadMedia(imageData.uri, imageData.type || 'image/jpeg', 'ad_image.jpg', jwtToken);
        if (uploadRes?.data?.data?.uid) {
          uploadedMediaUid = uploadRes.data.data.uid;
        } else {
           throw new Error('Image upload failed');
        }
      }

      let thumbnailUid = null;
      if (thumbnailAsset) {
        const uploadRes = await uploadMedia(thumbnailAsset.uri, thumbnailAsset.type || 'image/jpeg', thumbnailAsset.fileName || 'thumbnail.jpg', jwtToken);
        if (uploadRes?.data?.data?.uid) {
          thumbnailUid = uploadRes.data.data.uid;
        } else {
           throw new Error('Thumbnail image upload failed');
        }
      }
      
      navigation.navigate('AdUserDetails', { 
        adType: route.params?.key === 'text' ? 'Text' : 'Image', 
        title, 
        description, 
        media: route.params?.key === 'text' ? null : uploadedMediaUid,
        thumbnail: thumbnailUid,
        originalMedia: imageData,
        originalThumbnail: thumbnailAsset
      });
    } catch (error: any) {
      console.log("Error during image upload:", error);
      Alert.alert('Upload Error', error.message || 'Failed to upload image.');
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = (route.params?.key !== 'text' && !imageData) || !thumbnailAsset || !title || !description;

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <StatusBar
        barStyle={darkMode ? 'light-content' : 'dark-content'}
        backgroundColor={bg}
      />

      {/* ── Centered Header with Professional Back Icon ── */}
      <View style={[styles.header, { paddingTop: insets.top + 10, borderBottomColor: border }]}>
        <TouchableOpacity
          onPress={() => navigation?.navigate('CreateAd')}
          style={[styles.backBtn, { borderColor: border, backgroundColor: cardBg }]}
        >
          <Ionicons name="chevron-back" size={22} color={titleC} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>Create Ad</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1 }}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
              scrollEventThrottle={16}
            >
              {/* ── Centered Step Indicator with Status Icon ── */}
              <View style={styles.centeredSteps}>
                <View style={styles.stepRow}>
                  {[1, 2, 3].map((n) => (
                    <View key={n} style={styles.stepDotWrap}>
                      <View style={[
                        styles.stepDot,
                        { backgroundColor: n === 1 ? primary : border },
                      ]}>
                        {n === 1 ? (
                          <Ionicons name="checkmark" size={14} color="#FFF" />
                        ) : (
                          <Text style={[styles.stepDotNum, { color: subC }]}>{n}</Text>
                        )}
                      </View>
                      {n < 3 && <View style={[styles.stepLine, { backgroundColor: border }]} />}
                    </View>
                  ))}
                </View>
                <Text style={[styles.stepLabel, { color: primary }]}>Step 1 of 3</Text>
              </View>

              <Text style={[styles.heading, { color: titleC }]}>Image Campaign</Text>
              <Text style={[styles.subtext, { color: subC }]}>Upload your image and define campaign details</Text>

              {/* ── Professional Upload Card ── */}
              {!imageData ? (
                <TouchableOpacity
                  style={[styles.uploadCard, { backgroundColor: cardBg, borderColor: primary, borderStyle: 'dashed' }]}
                  onPress={pickImage}
                  activeOpacity={0.8}
                >
                  <View style={[styles.uploadIconWrap, { backgroundColor: badgeBg }]}>
                    <Ionicons name="image" size={32} color={primary} />
                  </View>
                  <Text style={[styles.uploadText, { color: titleC }]}>Tap to upload image</Text>
                  <Text style={[styles.uploadSub, { color: subC }]}>Professional JPG or PNG supported</Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.previewCard, { backgroundColor: cardBg, borderColor: border }]}>
                  <Image source={{ uri: imageData.uri }} style={styles.image} />
                  <View style={styles.metaRow}>
                    <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                      <Text style={[styles.badgeText, { color: badgeText }]}>{imageData.type}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                      <Text style={[styles.badgeText, { color: badgeText }]}>{imageData.size}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[styles.removeBtn, { backgroundColor: darkMode ? '#2A0D0D' : '#FEF2F2', borderColor: darkMode ? '#5A1A1A' : '#FECACA' }]}
                    onPress={() => setImageData(null)}
                  >
                    <Ionicons name="trash-outline" size={14} color={removeC} />
                    <Text style={[styles.removeText, { color: removeC }]}>Remove Image</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* ── Thumbnail Upload ── */}
              <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border, marginBottom: 20 }]}>
                <View style={[styles.sectionTitleRow, { marginBottom: 12 }]}>
                  <Ionicons name="image-outline" size={20} color={primary} />
                  <Text style={[styles.sectionTitle, { color: titleC }]}>Image Thumbnail</Text>
                </View>

                {!thumbnailAsset ? (
                  <TouchableOpacity
                    style={[styles.uploadCard, { backgroundColor: inputBg, borderColor: border, borderStyle: 'dashed', padding: 20, marginBottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12, elevation: 0 }]}
                    onPress={pickThumbnail}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="image" size={24} color={primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.uploadText, { color: titleC, fontSize: 14, marginBottom: 2 }]}>Add a Thumbnail</Text>
                      <Text style={{ color: subC, fontSize: 12 }}>Custom image for list view</Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={[styles.previewCard, { backgroundColor: inputBg, borderColor: border, marginBottom: 0, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, elevation: 0 }]}>
                    <Image source={{ uri: thumbnailAsset.uri }} style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: '#000' }} resizeMode="cover" />
                    <View style={{ flex: 1 }}>
                      <Text style={[{ color: titleC, fontWeight: '700', fontSize: 13 }]} numberOfLines={1}>{thumbnailAsset.fileName}</Text>
                      <TouchableOpacity
                        style={[styles.removeBtn, { paddingVertical: 6, marginTop: 8, backgroundColor: darkMode ? '#2A0D0D' : '#FEF2F2', borderColor: darkMode ? '#5A1A1A' : '#FECACA' }]}
                        onPress={() => setThumbnailAsset(null)}
                      >
                        <Ionicons name="trash-outline" size={14} color={removeC} />
                        <Text style={[styles.removeText, { color: removeC }]}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>

              {/* ── Campaign Details Card with Icons ── */}
              <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border }]}>
                <View style={styles.sectionTitleRow}>
                  <Ionicons name="document-text-outline" size={20} color={primary} />
                  <Text style={[styles.sectionTitle, { color: titleC }]}>Campaign Details</Text>
                </View>

                <Text style={[styles.fieldLabel, { color: subC }]}>Campaign Title</Text>
                <View style={[styles.inputContainer, { backgroundColor: inputBg, borderColor: border }]}>
                  <Ionicons name="pencil-outline" size={18} color={subC} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: inputText }]}
                    placeholder="e.g. Summer Sale 2026"
                    placeholderTextColor={placeholder}
                    value={title}
                    onChangeText={setTitle}
                    returnKeyType="next"
                  />
                </View>

                <Text style={[styles.fieldLabel, { color: subC }]}>Description</Text>
                <View style={[styles.inputContainer, styles.multiInputContainer, { backgroundColor: inputBg, borderColor: border }]}>
                  <MaterialCommunityIcons name="text-box" size={18} color={subC} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, styles.inputMulti, { color: inputText }]}
                    placeholder="Describe your campaign objectives..."
                    placeholderTextColor={placeholder}
                    multiline
                    value={description}
                    onChangeText={setDescription}
                    blurOnSubmit={true}
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                  />
                </View>
              </View>

              <View style={{ height: 300 }} />
            </ScrollView>

            {/* ── Footer with Locked Position ── */}
            <View style={[styles.footer, {
              backgroundColor: cardBg,
              borderTopColor: border,
              paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
              position: 'absolute', bottom: 0, left: 0, right: 0
            }]}>
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: btnBg, shadowColor: primary }, (isDisabled || loading) && styles.primaryButtonDisabled]}
                disabled={isDisabled || loading}
                onPress={handleNext}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryText}>{loading ? 'Uploading Image...' : 'Continue'}</Text>
                {!loading && <Ionicons name="arrow-forward" size={18} color="#E8F4FF" style={{ marginLeft: 8 }} />}
              </TouchableOpacity>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  centeredSteps: { alignItems: 'center', marginTop: 10, marginBottom: 20 },
  stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  stepDotWrap: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepDotNum: { fontSize: 12, fontWeight: '800' },
  stepLine: { width: 28, height: 2, marginHorizontal: 4, borderRadius: 1 },
  stepLabel: { fontSize: 13, fontWeight: '700', letterSpacing: 0.3 },
  heading: { fontSize: 26, fontWeight: '800', marginTop: 2, marginBottom: 4, letterSpacing: -0.3 },
  subtext: { fontSize: 14, marginBottom: 20, lineHeight: 20 },
  uploadCard: { padding: 36, borderRadius: 20, alignItems: 'center', marginBottom: 20, borderWidth: 1.5, elevation: 3 },
  uploadIconWrap: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  uploadText: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  uploadSub: { fontSize: 12 },
  previewCard: { padding: 14, borderRadius: 18, marginBottom: 20, borderWidth: 1, elevation: 2 },
  image: { width: '100%', height: 200, borderRadius: 12 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  badge: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  removeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 12, borderRadius: 10, borderWidth: 1, paddingVertical: 8 },
  removeText: { fontSize: 13, fontWeight: '700' },
  contentCard: { padding: 18, borderRadius: 20, borderWidth: 1, elevation: 2 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1.5, marginBottom: 16, paddingHorizontal: 12 },
  multiInputContainer: { alignItems: 'flex-start', paddingTop: 12 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 12, fontSize: 15 },
  inputMulti: { height: 100, textAlignVertical: 'top' },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1 },
  primaryButton: { height: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 6 },
  primaryButtonDisabled: { opacity: 0.4, shadowOpacity: 0, elevation: 0 },
  primaryText: { color: '#E8F4FF', fontSize: 16, fontWeight: '800' },
});