import { useLogStore } from "@/store/useLogStore";
import { locationService } from "@/services/location";
import { CameraIcon, ImageIcon, Loader, MapPin, MapPinOff } from "lucide-react-native";
import React, { useState } from "react";
import {
  Alert, Image, ScrollView, Switch, Text,
  TouchableOpacity, View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LocationData } from "@/types";

export default function CaptureScreen() {
  const router = useRouter();
  const { setDraftPhoto, setDraftLocation } = useLogStore();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [locLoading, setLocLoading] = useState(false);
  const [timestamp] = useState(new Date().toISOString());

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera permission is required to take photos.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      captureLocation();
    }
  };

  const pickFromRoll = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Media library access is required.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      captureLocation();
    }
  };

  const captureLocation = async () => {
    if (!locationEnabled) return;
    setLocLoading(true);
    const loc = await locationService.capture();
    setLocation(loc);
    setLocLoading(false);
  };

  const handleNext = () => {
    setDraftPhoto(photoUri);
    setDraftLocation(locationEnabled ? location : null, locationEnabled);
    router.push("/voice");
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text className="text-white text-2xl font-bold mb-1">Capture</Text>
        <Text className="text-slate-400 text-sm mb-6">
          {new Date(timestamp).toLocaleString()}
        </Text>

        {photoUri ? (
          <View className="mb-4">
            <Image
              source={{ uri: photoUri }}
              className="w-full h-64 rounded-2xl"
              resizeMode="cover"
            />
            <TouchableOpacity
              onPress={() => setPhotoUri(null)}
              className="absolute top-2 right-2 bg-black/60 rounded-full px-3 py-1"
            >
              <Text className="text-white text-xs">Retake</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View className="border-2 border-dashed border-slate-600 rounded-2xl h-52 items-center justify-center mb-4">
            <CameraIcon size={40} color="#64748b" />
            <Text className="text-slate-500 mt-2">No photo yet</Text>
          </View>
        )}

        <View className="flex-row gap-3 mb-6">
          <TouchableOpacity
            onPress={takePhoto}
            className="flex-1 bg-blue-600 p-4 rounded-2xl flex-row items-center justify-center"
          >
            <CameraIcon size={18} color="white" />
            <Text className="text-white font-semibold ml-2">Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={pickFromRoll}
            className="flex-1 bg-slate-700 p-4 rounded-2xl flex-row items-center justify-center"
          >
            <ImageIcon size={18} color="white" />
            <Text className="text-white font-semibold ml-2">Gallery</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-slate-800 rounded-2xl p-4 mb-3">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center">
              {locationEnabled
                ? <MapPin size={18} color="#3b82f6" />
                : <MapPinOff size={18} color="#64748b" />}
              <Text className="text-white font-medium ml-2">Include Location</Text>
            </View>
            <Switch
              value={locationEnabled}
              onValueChange={(v) => {
                setLocationEnabled(v);
                if (!v) setLocation(null);
              }}
              trackColor={{ false: "#374151", true: "#3b82f6" }}
            />
          </View>

          {locationEnabled && (
            <Text className="text-slate-400 text-sm">
              {locLoading
                ? "📍 Capturing GPS..."
                : locationService.format(location)}
            </Text>
          )}
          {!locationEnabled && (
            <Text className="text-slate-500 text-sm italic">
              Location will not be stored
            </Text>
          )}

          {locationEnabled && !location && !locLoading && (
            <TouchableOpacity onPress={captureLocation} className="mt-2">
              <Text className="text-blue-400 text-sm">Tap to capture location</Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          onPress={handleNext}
          className="bg-blue-600 p-5 rounded-2xl items-center mt-4"
        >
          <Text className="text-white font-bold text-lg">Next: Voice Note →</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
