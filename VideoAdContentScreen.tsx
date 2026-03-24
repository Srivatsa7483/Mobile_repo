import React, { useState, useContext, useEffect, useRef } from 'react';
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
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video'; // ADDED
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { uploadMedia } from './api';

// ─────────────────────────────────────────────
//  Types & Helpers
// ─────────────────────────────────────────────
interface VideoAsset {
  uri: string;
  fileName: string;
  fileSize: number;
  duration: number;
  mimeType: string;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getExtensionLabel(mimeType: string): string {
  const map: Record<string, string> = {
    'video/mp4': 'MP4', 'video/x-m4v': 'M4V', 'video/quicktime': 'MOV',
    'video/x-matroska': 'MKV', 'video/avi': 'AVI',
  };
  return map[mimeType] ?? mimeType?.split('/')[1]?.toUpperCase() ?? 'VIDEO';
}

export default function VideoAdContentScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { colors, darkMode } = useContext(ThemeContext);

  const [videoAsset, setVideoAsset] = useState<VideoAsset | null>(null);
  const [thumbnailAsset, setThumbnailAsset] = useState<any | null>(null);
  const [adTitle, setAdTitle] = useState('');
  const [description, setDescription] = useState('');
  const [picking, setPicking] = useState(false);
  const [loading, setLoading] = useState(false);

  const player = useVideoPlayer(null, (player) => {
    player.loop = false;
  });

  useEffect(() => {
    const subscription = player.addListener('playToEnd', () => {
      player.seekBy(-player.duration); // reset to start
      player.pause();                  // stay paused on last frame
    });
    return () => subscription.remove();
  }, [player]);

  useEffect(() => {
    if (videoAsset) {
      player.replace(videoAsset.uri);
      player.play();
    } else {
      player.replace(null);
    }
  }, [videoAsset, player]);

  // Store player reference for cleanup
  const playerRef = useRef(player);
  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  // Stop video when navigating away
  useEffect(() => {
    return () => {
      const currentPlayer = playerRef.current;
      if (currentPlayer && currentPlayer !== null) {
        try {
          currentPlayer.pause();
          currentPlayer.replace(null);
        } catch (error) {
          // Player already released, ignore error
          console.log('Video player already released');
        }
      }
    };
  }, []);

  // Stop video when screen loses focus (navigation)
  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      const currentPlayer = playerRef.current;
      if (currentPlayer && currentPlayer !== null) {
        try {
          currentPlayer.pause();
        } catch (error) {
          console.log('Video player already released');
        }
      }
    });

    return unsubscribe;
  }, [navigation]);

  // ── Dark-aware tokens ──────────────────────
  const bg = darkMode ? '#05070d' : '#F2F3F8';
  const cardBg = darkMode ? '#101524' : '#FFFFFF';
  const headerBg = darkMode ? '#101524' : '#FFFFFF';
  const inputBg = darkMode ? '#05070d' : '#FFFFFF';
  const border = darkMode ? '#2A3050' : '#E2E5EF';
  const titleC = darkMode ? '#F0F4FF' : '#111827';
  const subC = darkMode ? '#8A93B0' : '#6B7280';
  const primary = '#FF6B00';
  const btnBg = '#FF6B00';
  const inputText = darkMode ? '#F0F4FF' : '#111827';
  const placeholder = darkMode ? '#8A93B0' : '#9CA3AF';
  const mediaBtnText = darkMode ? '#FF8F3D' : '#374151';
  const uploadBoxBg = darkMode ? '#05070d' : '#EDEEF5';
  const uploadBorder = darkMode ? '#2A3050' : '#B0B8DC';
  const badgeBg = darkMode ? '#FF6B0015' : '#FF6B0015';
  const badgeText = '#FF6B00';

  const pickVideo = async (useCamera: boolean) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('Permission required'); return; }

    setPicking(true);
    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: 120 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'] });

    if (!result.canceled) {
      const asset = result.assets[0];
      setVideoAsset({
        uri: asset.uri,
        fileName: asset.fileName ?? 'video.mp4',
        fileSize: asset.fileSize ?? 0,
        duration: asset.duration ?? 0,
        mimeType: asset.mimeType ?? 'video/mp4',
      });
    }
    setPicking(false);
  };

  const pickThumbnail = async (useCamera: boolean) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('Permission required'); return; }

    setPicking(true);
    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });

    if (!result.canceled) {
      const asset = result.assets[0];
      setThumbnailAsset({
        uri: asset.uri,
        fileName: asset.fileName ?? 'thumbnail.jpg',
        fileSize: asset.fileSize ?? 0,
        mimeType: asset.mimeType ?? 'image/jpeg',
      });
    }
    setPicking(false);
  };

  const canProceed = videoAsset !== null && thumbnailAsset !== null && adTitle.trim().length > 0;

  const handleNext = async () => {
    if (!canProceed) return;

    setLoading(true);
    try {
      const jwtToken = await AsyncStorage.getItem('session_token') || '';

      let uploadedVideoUid = null;
      if (videoAsset) {
        const uploadRes = await uploadMedia(videoAsset.uri, videoAsset.mimeType || 'video/mp4', videoAsset.fileName || 'ad_video.mp4', jwtToken);
        if (uploadRes?.data?.data?.uid) {
          uploadedVideoUid = uploadRes.data.data.uid;
        } else {
          throw new Error('Video upload failed');
        }
      }

      let thumbnailUid = null;
      if (thumbnailAsset) {
        const uploadRes = await uploadMedia(thumbnailAsset.uri, thumbnailAsset.mimeType || 'image/jpeg', thumbnailAsset.fileName || 'thumbnail.jpg', jwtToken);
        if (uploadRes?.data?.data?.uid) {
          thumbnailUid = uploadRes.data.data.uid;
        } else {
          throw new Error('Thumbnail image upload failed');
        }
      }

      // Stop the player explicitly before navigating
      const currentPlayer = playerRef.current;
      if (currentPlayer && currentPlayer !== null) {
        try { currentPlayer.pause(); } catch (e) { }
      }

      navigation.navigate('AdUserDetails', {
        adType: 'Video',
        title: adTitle,
        description,
        media: uploadedVideoUid,
        thumbnail: thumbnailUid,
        originalMedia: videoAsset,
        originalThumbnail: thumbnailAsset
      });
    } catch (error: any) {
      console.log("Error during video upload:", error);
      Alert.alert('Upload Error', error.message || 'Failed to upload media.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: bg }]}>
      <StatusBar
        backgroundColor={darkMode ? '#141929' : '#FFFFFF'}
        barStyle={darkMode ? 'light-content' : 'dark-content'}
      />

      {/* ── Header ── */}
      <View style={[styles.header, { backgroundColor: headerBg, borderBottomColor: border, paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation?.navigate('CreateAd')} style={[styles.backBtn, { borderColor: border, backgroundColor: cardBg }]}>
          <Ionicons name="chevron-back" size={22} color={titleC} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: titleC }]}>Create Ad</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1 }}>

            {/* ── Step Indicator ── */}
            <View style={[styles.stepContainer, { backgroundColor: headerBg, borderBottomColor: border }]}>
              <View style={styles.stepRow}>
                {[1, 2, 3].map((n) => (
                  <View key={n} style={styles.stepDotWrap}>
                    <View style={[styles.stepDot, { backgroundColor: n === 1 ? primary : border }]}>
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

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={[styles.sectionLabel, { color: titleC }]}>Video Content</Text>

              {/* ── Upload / Preview ── */}
              {!videoAsset ? (
                <TouchableOpacity
                  style={[styles.uploadBox, { backgroundColor: uploadBoxBg, borderColor: uploadBorder, borderStyle: 'dashed' }]}
                  onPress={() => pickVideo(false)}
                  disabled={picking}
                  activeOpacity={0.8}
                >
                  <View style={[styles.uploadIconCircle, { backgroundColor: badgeBg }]}>
                    {picking ? <ActivityIndicator color={primary} /> : <Ionicons name="cloud-upload" size={32} color={primary} />}
                  </View>
                  <Text style={[styles.uploadTitle, { color: titleC }]}>Tap to upload video</Text>
                  <Text style={[styles.uploadSub, { color: subC }]}>MP4, MOV supported (Max 50MB)</Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.previewCard, { backgroundColor: cardBg, borderColor: border }]}>
                  {/* ── NEW: Video Preview ── */}
                  <View style={styles.videoPreviewWrapper}>
                    <VideoView
                      style={styles.videoPreview}
                      player={player}
                      contentFit="cover"
                      allowsFullscreen
                      allowsPictureInPicture
                      nativeControls={true}
                    />
                  </View>

                  <View style={styles.videoInfoContainer}>
                    <Text style={[styles.fileName, { color: titleC, marginTop: 12, marginBottom: 8 }]} numberOfLines={1}>
                      {videoAsset.fileName}
                    </Text>
                    <View style={styles.metaBadgeRow}>
                      <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.badgeText, { color: badgeText }]}>{getExtensionLabel(videoAsset.mimeType)}</Text>
                      </View>
                      <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.badgeText, { color: badgeText }]}>{formatBytes(videoAsset.fileSize)}</Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[styles.removeBtn, { backgroundColor: darkMode ? '#2A0D0D' : '#FEF2F2', borderColor: darkMode ? '#5A1A1A' : '#FECACA' }]}
                    onPress={() => setVideoAsset(null)}
                  >
                    <Ionicons name="trash-outline" size={14} color="#EF4444" />
                    <Text style={[styles.removeText, { color: '#EF4444' }]}>Remove Video</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* ── Camera / Gallery buttons ── */}
              <View style={styles.mediaRow}>
                <TouchableOpacity
                  style={[styles.mediaBtn, { backgroundColor: cardBg, borderColor: border }]}
                  onPress={() => pickVideo(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera-outline" size={20} color={primary} />
                  <Text style={[styles.mediaBtnText, { color: mediaBtnText }]}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.mediaBtn, { backgroundColor: cardBg, borderColor: border }]}
                  onPress={() => pickVideo(false)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="images-outline" size={20} color={primary} />
                  <Text style={[styles.mediaBtnText, { color: mediaBtnText }]}>Gallery</Text>
                </TouchableOpacity>
              </View>

              {/* ── Thumbnail Upload (Optional) ── */}
              <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border, marginBottom: 20, padding: 16 }]}>
                <View style={[styles.sectionTitleRow, { marginBottom: 12 }]}>
                  <Ionicons name="image-outline" size={20} color={primary} />
                  <Text style={[styles.sectionTitle, { color: titleC }]}>Video Thumbnail</Text>
                </View>

                {!thumbnailAsset ? (
                  <TouchableOpacity
                    style={[styles.uploadBox, { backgroundColor: uploadBoxBg, borderColor: uploadBorder, borderStyle: 'dashed', paddingVertical: 20, marginBottom: 0 }]}
                    onPress={() => pickThumbnail(false)}
                    disabled={picking}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="image" size={24} color={primary} style={{ marginBottom: 6 }} />
                    <Text style={[styles.uploadTitle, { color: titleC, fontSize: 13, marginBottom: 2 }]}>Tap to add a custom thumbnail</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={[styles.previewCard, { backgroundColor: inputBg, borderColor: border, marginBottom: 0, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                    <Image source={{ uri: thumbnailAsset.uri }} style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: '#000' }} resizeMode="cover" />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fileName, { color: titleC }]} numberOfLines={1}>{thumbnailAsset.fileName}</Text>
                      <TouchableOpacity
                        style={[styles.removeBtn, { paddingVertical: 6, marginTop: 8, backgroundColor: darkMode ? '#2A0D0D' : '#FEF2F2', borderColor: darkMode ? '#5A1A1A' : '#FECACA' }]}
                        onPress={() => setThumbnailAsset(null)}
                      >
                        <Ionicons name="trash-outline" size={14} color="#EF4444" />
                        <Text style={[styles.removeText, { color: '#EF4444' }]}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>

              {/* ── Campaign Details ── */}
              <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: border }]}>
                <View style={styles.sectionTitleRow}>
                  <Ionicons name="document-text-outline" size={20} color={primary} />
                  <Text style={[styles.sectionTitle, { color: titleC }]}>Campaign Details</Text>
                </View>

                <Text style={[styles.fieldLabel, { color: subC }]}>Ad Title</Text>
                <View style={[styles.inputContainer, { backgroundColor: inputBg, borderColor: border }]}>
                  <Ionicons name="pencil-outline" size={18} color={subC} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: inputText }]}
                    placeholder="Enter a catchy title..."
                    placeholderTextColor={placeholder}
                    value={adTitle}
                    onChangeText={(t) => t.length <= 100 && setAdTitle(t)}
                  />
                </View>

                <Text style={[styles.fieldLabel, { color: subC }]}>Description</Text>
                <View style={[styles.inputContainer, styles.multiInputContainer, { backgroundColor: inputBg, borderColor: border }]}>
                  <MaterialCommunityIcons name="text-box" size={18} color={subC} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, styles.inputMulti, { color: inputText }]}
                    placeholder="Describe your product objectives..."
                    placeholderTextColor={placeholder}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                  />
                </View>
              </View>

              <View style={{ height: 300 }} />
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

      {/* ── Footer ── */}
      <View style={[styles.footer, {
        backgroundColor: cardBg,
        borderTopColor: border,
        paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
      }]}>
        <TouchableOpacity
          style={[
            styles.primaryButton,
            { backgroundColor: btnBg, shadowColor: primary },
            (!canProceed || loading) && styles.primaryButtonDisabled,
          ]}
          onPress={handleNext}
          disabled={!canProceed || loading}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryText}>{loading ? 'Uploading Video...' : 'CONTINUE'}</Text>
          {!loading && <Ionicons name="arrow-forward" size={18} color="#E8F4FF" style={{ marginLeft: 8 }} />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  stepContainer: { paddingVertical: 14, borderBottomWidth: 1, alignItems: 'center', gap: 6 },
  stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  stepDotWrap: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepDotNum: { fontSize: 12, fontWeight: '800' },
  stepLine: { width: 28, height: 2, marginHorizontal: 4, borderRadius: 1 },
  stepLabel: { fontSize: 13, fontWeight: '700', letterSpacing: 0.3 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20 },
  sectionLabel: { fontSize: 14, fontWeight: '700', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  uploadBox: { borderRadius: 18, borderWidth: 1.5, alignItems: 'center', paddingVertical: 32, marginBottom: 16 },
  uploadIconCircle: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  uploadTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  uploadSub: { fontSize: 12, marginBottom: 16 },
  previewCard: { padding: 16, borderRadius: 18, marginBottom: 20, borderWidth: 1 },
  videoPreviewWrapper: { width: '100%', height: 200, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' }, // NEW
  videoPreview: { width: '100%', height: '100%' }, // NEW
  videoInfoContainer: { marginBottom: 12 },
  metaBadgeRow: { flexDirection: 'row', gap: 8 },
  badge: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  fileName: { fontSize: 13, fontWeight: '700' },
  removeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, borderRadius: 10, borderWidth: 1, paddingVertical: 8 },
  removeText: { fontSize: 13, fontWeight: '700' },
  mediaRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  mediaBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, paddingVertical: 12, borderWidth: 1 },
  mediaBtnText: { fontWeight: '700', fontSize: 14 },
  contentCard: { padding: 18, borderRadius: 20, borderWidth: 1 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1.5, marginBottom: 16, paddingHorizontal: 12 },
  multiInputContainer: { alignItems: 'flex-start', paddingTop: 12 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 12, fontSize: 15 },
  inputMulti: { height: 100, textAlignVertical: 'top' },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1 },
  primaryButton: { height: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 6 },
  primaryButtonDisabled: { opacity: 0.4, elevation: 0 },
  primaryText: { color: '#E8F4FF', fontSize: 16, fontWeight: '800' },
});