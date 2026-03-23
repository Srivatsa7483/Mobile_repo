import React, { useState, useEffect, useContext } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Modal,
  ActivityIndicator, ScrollView, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeContext } from './ThemeContext';
import { updateAdvertisement } from './api';

export default function EditAdModal({ visible, ad, onClose, onSuccess }: any) {
  const { darkMode } = useContext(ThemeContext);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  // We should only pre-fill once the ad data is passed down
  useEffect(() => {
    if (ad && visible) {
      setTitle(ad.title || '');
      setDescription(ad.description || '');
      // If there are more specific CTA and Dates we want to expose, we'd handle them here
    }
  }, [ad, visible]);

  if (!visible || !ad) return null;

  const bg = darkMode ? '#05070d' : '#F8FAFC';
  const cardBg = darkMode ? '#101524' : '#FFFFFF';
  const inputBg = darkMode ? '#05070d' : '#F1F5F9';
  const border = darkMode ? '#2A3050' : '#E2E8F0';
  const textC = darkMode ? '#F0F4FF' : '#0F172A';
  const subC = darkMode ? '#8A93B0' : '#64748B';
  const primary = '#FF6B00';

  const handleUpdate = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Validation Error', 'Title and Description are required.');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('session_token') || '';
      // We merge the existing raw ad data with the updated fields, ensuring we reuse cta and content
      const updatePayload = {
        title,
        description,
        cta: ad.cta || {},
        content: ad.content || {}
      };

      const res = await updateAdvertisement(ad.uid, updatePayload, token);
      // ✅ Fix — handle null response body
      if (res?.response?.ok) {
        Alert.alert('Success', 'Advertisement updated successfully.');
        // ✅ Pass back the updated ad fields manually since API returns empty body
        onSuccess({ ...ad, title, description });
        onClose();
      } else {
        throw new Error(res?.data?.message || 'Failed to update ad.');
      }
    } catch (error: any) {
      console.error('Update Error:', error);
      Alert.alert('Error', error.message || 'Could not update advertisement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.modalContent, { backgroundColor: cardBg, borderColor: border }]}>
          <View style={[styles.header, { borderBottomColor: border }]}>
            <Text style={[styles.headerTitle, { color: textC }]}>Edit Draft Ad</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={textC} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollArea}>
            <Text style={[styles.label, { color: textC }]}>Ad Title</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, color: textC, borderColor: border }]}
              placeholder="Enter Ad Title"
              placeholderTextColor={subC}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={[styles.label, { color: textC }]}>Ad Description</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: inputBg, color: textC, borderColor: border }]}
              placeholder="Enter Ad Description"
              placeholderTextColor={subC}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            {/* Extended fields like CTA and Dates can be added here if needed to be exposed for edits */}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: border }]}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: border }]}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={[styles.cancelBtnText, { color: textC }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: primary }]}
              onPress={handleUpdate}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.saveBtnText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  scrollArea: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    marginBottom: 20,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    minHeight: 120,
    marginBottom: 20,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
