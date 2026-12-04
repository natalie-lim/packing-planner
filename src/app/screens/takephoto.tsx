import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { photoToDraft } from "@/lib/photoToDraft";
import { FlowHeader } from "@/ui/header";

const CORNER = "absolute h-8 w-8 border-[#1a7259]";

export default function TakePhotoScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // One backend call (one LLM call) per photo. On failure the user can still
  // continue and fill the details in by hand.
  const usePhoto = async () => {
    if (!photoUri || analyzing) return;
    setAnalyzing(true);
    setError(null);
    try {
      const draft = await photoToDraft(photoUri);
      router.push({
        pathname: "/screens/confirmitem",
        params: {
          tripId,
          photoUri,
          name: draft.name,
          category: draft.category,
          quantity: String(draft.quantity),
          weightLbsEach: String(draft.weightLbsEach),
          laptop: String(draft.flags.laptop),
          liquid: String(draft.flags.liquid),
        },
      });
    } catch (e) {
      console.warn("photoToDraft failed", e);
      setError("Couldn't identify the item. You can enter it manually.");
    } finally {
      setAnalyzing(false);
    }
  };

  const takePhoto = async () => {
    if (busy || !cameraRef.current) return;
    setBusy(true);
    try {
      const photo = await cameraRef.current.takePictureAsync();
      if (photo?.uri) setPhotoUri(photo.uri);
    } finally {
      setBusy(false);
    }
  };

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  };

  const showCamera = !photoUri && permission?.granted;

  return (
    <SafeAreaView className="flex-1 bg-[#dfece3]" edges={["top", "bottom"]}>
      <View className="flex-1 bg-[#dfece3] px-5 pb-5 pt-1">
        <FlowHeader title="Take a photo" />

        <View className="mt-3 flex-1 items-center justify-center overflow-hidden rounded-3xl bg-[#cce6d3]">
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
            />
          ) : showCamera ? (
            <CameraView
              ref={cameraRef}
              facing="back"
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
              }}
            />
          ) : permission && !permission.granted ? (
            <View className="items-center gap-4 px-8">
              <Text className="text-center text-lg text-[#1a3d32]" style={{ fontFamily: "IBMPlexSans_400Regular" }}>
                {permission.canAskAgain
                  ? "Camera access is needed to photograph items."
                  : "Camera access is turned off. Enable it in Settings, or choose from your gallery."}
              </Text>
              {permission.canAskAgain && (
                <Pressable
                  onPress={requestPermission}
                  className="rounded-2xl bg-[#1a7259] px-6 py-3 active:opacity-80"
                >
                  <Text className="text-base text-white" style={{ fontFamily: "IBMPlexSans_700Bold" }}>
                    Allow camera
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}

          {!photoUri && (
            <>
              <View
                className={`${CORNER} left-4 top-4 border-l-2 border-t-2`}
              />
              <View
                className={`${CORNER} right-4 top-4 border-r-2 border-t-2`}
              />
              <View
                className={`${CORNER} bottom-4 left-4 border-b-2 border-l-2`}
              />
              <View
                className={`${CORNER} bottom-4 right-4 border-b-2 border-r-2`}
              />
              {showCamera && (
                <Text className="rounded-lg bg-black/30 px-3 py-1 text-lg text-white" style={{ fontFamily: "IBMPlexSans_400Regular" }}>
                  Fit one item in the frame
                </Text>
              )}
            </>
          )}
        </View>

        {photoUri ? (
          <View className="gap-3 pb-2 pt-6">
            {error && (
              <Text className="text-center text-base text-[#8a5a1c]" style={{ fontFamily: "IBMPlexSans_400Regular" }}>
                {error}
              </Text>
            )}
            <Pressable
              onPress={
                error
                  ? () =>
                      router.push({
                        pathname: "/screens/confirmitem",
                        params: { tripId },
                      })
                  : usePhoto
              }
              disabled={analyzing}
              className="items-center rounded-3xl bg-[#1a7259] py-4 active:opacity-80"
            >
              {analyzing ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-lg text-white" style={{ fontFamily: "IBMPlexSans_700Bold" }}>
                  {error ? "Enter manually" : "Use this photo"}
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={() => {
                setPhotoUri(null);
                setError(null);
              }}
              className="items-center active:opacity-70"
            >
              <Text className="text-base text-[#5b7568]" style={{ fontFamily: "IBMPlexSans_400Regular" }}>Retake</Text>
            </Pressable>
          </View>
        ) : (
          <View className="items-center gap-3 pb-2 pt-8">
            <Pressable
              onPress={takePhoto}
              disabled={!showCamera}
              className={`h-20 w-20 items-center justify-center rounded-full border-2 border-[#1a7259] active:opacity-80 ${
                showCamera ? "" : "opacity-40"
              }`}
            >
              <View className="h-16 w-16 rounded-full bg-[#1a7259]" />
            </Pressable>
            <Text className="text-base text-[#1a7259]" style={{ fontFamily: "IBMPlexSans_700Bold" }}>
              Take photo
            </Text>
            <View className="flex-row gap-6">
              <Pressable accessibilityRole="button" onPress={pickFromGallery} className="min-h-11 justify-center active:opacity-70">
                <Text className="text-base text-[#2f5c48]" style={{ fontFamily: "IBMPlexSans_600SemiBold" }}>
                  Choose from gallery
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.replace({ pathname: "/screens/confirmitem", params: { tripId } })}
                className="min-h-11 justify-center active:opacity-70"
              >
                <Text className="text-base text-[#2f5c48]" style={{ fontFamily: "IBMPlexSans_600SemiBold" }}>
                  Type it instead
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
