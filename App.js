import React, { useEffect, useRef, useState } from "react";
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  Platform,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";

// Only use PROVIDER_GOOGLE on Android — undefined lets iOS use Apple Maps
const MAP_PROVIDER = Platform.OS === "android" ? PROVIDER_GOOGLE : undefined;

export default function App() {
  const [coords, setCoords] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const mapRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Location permission denied");
        return;
      }
      try {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setCoords(pos.coords);
      } catch (e) {
        setErrorMsg("Could not get location: " + e.message);
      }
    })();
  }, []);

  const region = coords
    ? {
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }
    : {
        // Default to India if location not yet available
        latitude: 19.076,
        longitude: 72.877,
        latitudeDelta: 5,
        longitudeDelta: 5,
      };

  return (
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Repro: react-native-maps + Expo SDK 54</Text>
      <Text style={styles.subtitle}>
        newArchEnabled: true | Provider: {Platform.OS === "android" ? "PROVIDER_GOOGLE" : "default (Apple)"}
      </Text>

      {/* ─── BUG 1: MapView blank in production APK ─── */}
      <Text style={styles.sectionLabel}>BUG 1 — MapView (blank in prod APK)</Text>
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={MAP_PROVIDER}
          initialRegion={region}
          showsUserLocation={true}
          onMapReady={() => setMapReady(true)}
          onError={(e) => setErrorMsg("MapView error: " + JSON.stringify(e.nativeEvent))}
        >
          {coords && (
            <Marker
              coordinate={{ latitude: coords.latitude, longitude: coords.longitude }}
              title="Device location"
            />
          )}
        </MapView>
      </View>

      {/* Debug info */}
      <View style={styles.debugBox}>
        <Text style={styles.debugText}>onMapReady fired: {String(mapReady)}</Text>
        <Text style={styles.debugText}>
          Coords: {coords ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : "waiting..."}
        </Text>
        {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
      </View>

      {/* ─── BUG 2: TextInput invisible in production APK ─── */}
      <Text style={styles.sectionLabel}>BUG 2 — TextInput (invisible text in prod APK)</Text>
      <Text style={styles.note}>
        No explicit `color` set on style — text invisible in production APK on some Android devices.
      </Text>
      <TextInput
        style={styles.inputBuggy}
        placeholder="Type here (text may be invisible in prod APK)"
        value={inputValue}
        onChangeText={setInputValue}
        keyboardType="numeric"
        // BUG: missing color: "#000" and placeholderTextColor
      />

      <Text style={styles.sectionLabel}>Fixed TextInput (for comparison)</Text>
      <TextInput
        style={styles.inputFixed}
        placeholder="Type here (fixed with explicit color)"
        placeholderTextColor="#999"
        value={inputValue}
        onChangeText={setInputValue}
        keyboardType="numeric"
        // FIX: explicit color + backgroundColor + placeholderTextColor
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 16, fontWeight: "500", color: "#111", marginBottom: 4, marginTop: 40 },
  subtitle: { fontSize: 12, color: "#666", marginBottom: 20 },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#333",
    marginTop: 20,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#1E90FF",
    paddingLeft: 8,
  },
  mapContainer: {
    height: 260,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  map: { flex: 1, width: "100%" },
  debugBox: {
    marginTop: 8,
    padding: 10,
    backgroundColor: "#fff",
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: "#ddd",
  },
  debugText: { fontSize: 12, color: "#444", lineHeight: 20 },
  errorText: { fontSize: 12, color: "red", marginTop: 4 },
  note: { fontSize: 11, color: "#888", marginBottom: 6, fontStyle: "italic" },
  inputBuggy: {
    height: 48,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    // ⚠ No `color` property — BUG
  },
  inputFixed: {
    height: 48,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    color: "#000",           // ✅ FIX
  },
});
