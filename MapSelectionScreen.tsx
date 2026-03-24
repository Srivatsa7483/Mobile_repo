import React, { useState, useContext, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MapView, { Marker, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './ThemeContext';
import { Image } from 'react-native';
import appJson from './app.json';

const { width, height } = Dimensions.get('window');
const GOOGLE_API_KEY = appJson.expo.extra.googleMapsApiKey;

export default function MapSelectionScreen({ navigation, route }: any) {
  // console.log("🟡 MAP SCREEN RECEIVED ID:", route.params?.adId);
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const { darkMode } = useContext(ThemeContext);

  // States
  const [search, setSearch] = useState('');
  const [places, setPlaces] = useState<any[]>([]);
  const [radius, setRadius] = useState(1500);
  const [isLocked, setIsLocked] = useState(false);
  const [mapType, setMapType] = useState<'standard' | 'satellite'>('standard');
  const [loading, setLoading] = useState(false);

  const [region, setRegion] = useState({
    latitude: 12.9716,
    longitude: 77.5946,
    latitudeDelta: 0.015, // Zoomed in initially
    longitudeDelta: 0.015,
  });

  const { colors } = useContext(ThemeContext);
  const primary = colors.primary || '#FF6B00';

  // 1. Google Places Autocomplete Listing
  const searchPlaces = async (query: string) => {
    setSearch(query);
    if (query.length < 3) { setPlaces([]); return; }

    try {
      const resp = await fetch(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${query}&key=${GOOGLE_API_KEY}`
      );
      const data = await resp.json();
      setPlaces(data.predictions || []);
    } catch (e) { console.error(e); }
  };

  // 2. Locate and Zoom on Selection
  const selectPlace = async (placeId: string, description: string) => {
    setLoading(true);
    setPlaces([]);
    setSearch(description);
    try {
      const resp = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${GOOGLE_API_KEY}`
      );
      const data = await resp.json();
      const loc = data.result.geometry.location;

      const newRegion = {
        latitude: loc.lat,
        longitude: loc.lng,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      };
      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 1000);
    } catch (e) { Alert.alert("Error", "Could not fetch details"); }
    finally { setLoading(false); }
  };

  const reverseGeocode = async (lat: number, lng: number) => {
    setLoading(true);
    try {
      const resp = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}`
      );
      const data = await resp.json();
      if (data.results && data.results.length > 0) {
        setSearch(data.results[0].formatted_address);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // Debounced reverse geocode on region change
  useEffect(() => {
    if (isLocked) return;
    const timer = setTimeout(() => {
      // Only reverse geocode if search is empty or default
      if (search.length === 0 || search === "Selected Source") {
        reverseGeocode(region.latitude, region.longitude);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [region]);

  const handleDone = () => {
    const returnTo = route.params?.returnTo || 'AdPublish';

    // Merge back ALL original params + the new selectedLocation
    navigation.navigate(returnTo, {
      ...route.params,           // ← preserve everything (title, description, adType, media, etc.)
      selectedLocation: {
        address: search || "Selected Source",
        latitude: region.latitude,
        longitude: region.longitude,
        radius: radius
      }
    });
  };
  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={region}
        mapType={mapType}
        onRegionChangeComplete={(reg) => {
          if (!isLocked) setRegion(reg); // Only update coordinates if unlocked
        }}
      >
        <Marker coordinate={region} />
        {!route.params?.hideRadius && (
          <Circle
            center={region}
            radius={radius}
            fillColor={primary + '33'}
            strokeColor={primary}
          />
        )}
      </MapView>

      {/* Floating Header & Search List */}
      <View style={[styles.floatingUI, { top: insets.top + 10 }]}>
        <View style={styles.searchRow}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color="#000" />
          </TouchableOpacity>
          <View style={styles.searchBar}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search building, street, or city..."
              value={search}
              onChangeText={searchPlaces}
            />
            {loading && <ActivityIndicator size="small" color={primary} />}
          </View>
        </View>

        {places.length > 0 && (
          <View style={styles.placesList}>
            <FlatList
              data={places}
              keyExtractor={(item) => item.place_id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.placeItem}
                  onPress={() => selectPlace(item.place_id, item.description)}
                >
                  <Ionicons name="location-sharp" size={18} color={primary} />
                  <Text style={styles.placeText} numberOfLines={1}>{item.description}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}
      </View>

      {/* Lock & Map Type Controls */}
      <View style={styles.sideButtons}>
        <TouchableOpacity
          style={[styles.circleBtn, isLocked && { backgroundColor: '#EF4444' }]}
          onPress={() => setIsLocked(!isLocked)}
        >
          <Ionicons name={isLocked ? "lock-closed" : "lock-open-outline"} size={22} color={isLocked ? "#FFF" : "#000"} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.circleBtn} onPress={() => setMapType(mapType === 'standard' ? 'satellite' : 'standard')}>
          <MaterialCommunityIcons name="layers-outline" size={22} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Bottom Panel */}
      <View style={[styles.bottomCard, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.dragIndicator} />
        {!route.params?.hideRadius && (
          <View style={styles.radiusRow}>
            <View style={styles.radiusDisplay}>
              <Text style={styles.radiusVal}>{(radius / 1000).toFixed(1)} km</Text>
              <Text style={styles.radiusMeters}>{radius} meters</Text>
            </View>
            <View style={styles.stepper}>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setRadius(r => Math.max(100, r - 100))}>
                <Ionicons name="remove" size={24} color={primary} />
              </TouchableOpacity>
              <View style={styles.stepDivider} />
              <TouchableOpacity style={styles.stepBtn} onPress={() => setRadius(r => Math.min(50000, r + 100))}>
                <Ionicons name="add" size={24} color={primary} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        <TouchableOpacity style={[styles.doneBtn, { backgroundColor: primary }]} onPress={handleDone}>
          <Text style={styles.doneText}>Confirm Location</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: width, height: height },
  floatingUI: { position: 'absolute', left: 16, right: 16, gap: 4 },
  searchRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  iconBtn: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 4 },
  searchBar: { flex: 1, height: 48, borderRadius: 12, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, elevation: 4 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', color: '#1E293B' },
  placesList: { backgroundColor: '#FFF', borderRadius: 12, marginTop: 4, maxHeight: 200, elevation: 4, overflow: 'hidden' },
  placeItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 0.5, borderBottomColor: '#F1F5F9', gap: 10 },
  placeText: { fontSize: 13, color: '#475569', flex: 1 },
  sideButtons: { position: 'absolute', right: 16, top: height * 0.4, gap: 12 },
  circleBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', elevation: 4 },
  bottomCard: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, elevation: 20 },
  dragIndicator: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#E2E8F0', alignSelf: 'center', marginBottom: 15 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  radiusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  radiusDisplay: { gap: 2 },
  radiusVal: { fontSize: 18, fontWeight: '900', color: '#1E293B' },
  radiusMeters: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  stepBtn: { padding: 10, width: 50, alignItems: 'center' },
  stepDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },
  doneBtn: { height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});

const logoStyles = StyleSheet.create({
  miniLogoImage: {
    width: 36,
    height: 38,
    borderRadius: 8,
  }
});