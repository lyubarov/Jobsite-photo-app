import { extractStructuredLog } from "@/services/extraction";
import { transcriptionService } from "@/services/transcription";
import { useLogStore } from "@/store/useLogStore";
import { AudioModule, RecordingPresets, useAudioRecorder } from "expo-audio";
import { useRouter } from "expo-router";
import { ChevronLeft, Mic, StopCircle, Type } from "lucide-react-native";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Mode = "voice" | "text";

export default function VoiceScreen() {
  const router = useRouter();
  const { setDraftTranscript, setDraftStructured } = useLogStore();

  const [mode, setMode] = useState<Mode>("voice");
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [typedText, setTypedText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const startRecording = async () => {
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Microphone permission denied",
          "Switch to text input to continue.",
          [{ text: "Use Text", onPress: () => setMode("text") }],
        );
        return;
      }
      await audioRecorder.record();
      setIsRecording(true);
    } catch {
      Alert.alert(
        "Error",
        "Could not start recording. Try text input instead.",
      );
      setMode("text");
    }
  };

  const stopRecording = async () => {
    await audioRecorder.stop();
    setIsRecording(false);
    setAudioUri(audioRecorder.uri ?? null);
  };

  const handleProcess = async () => {
    const hasVoice = mode === "voice" && audioUri;
    const hasText = mode === "text" && typedText.trim().length > 0;

    if (!hasVoice && !hasText) {
      Alert.alert(
        "Nothing to process",
        "Record a voice note or type your update.",
      );
      return;
    }

    setIsProcessing(true);
    try {
      const { transcript } = await transcriptionService.transcribe({
        audioUri: hasVoice ? audioUri : null,
        typedText: hasText ? typedText : undefined,
      });

      const structured = extractStructuredLog(transcript);
      setDraftTranscript(transcript);
      setDraftStructured(structured);
      router.push("/review");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View className="flex-row items-center gap-2">
          <Pressable onPress={() => router.back()}>
            <ChevronLeft size={24} color="white" />
          </Pressable>

          <Text className="text-white text-2xl font-bold mb-1">Voice Note</Text>
        </View>
        <Text className="text-slate-400 text-sm mb-6">
          Record a voice note or type your progress update
        </Text>

        <View className="flex-row bg-slate-800 rounded-2xl p-1 mb-6">
          {(["voice", "text"] as Mode[]).map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMode(m)}
              className={`flex-1 p-3 rounded-xl flex-row items-center justify-center ${
                mode === m ? "bg-blue-600" : ""
              }`}
            >
              {m === "voice" ? (
                <Mic size={16} color={mode === m ? "white" : "#64748b"} />
              ) : (
                <Type size={16} color={mode === m ? "white" : "#64748b"} />
              )}
              <Text
                className={`ml-2 font-medium ${mode === m ? "text-white" : "text-slate-500"}`}
              >
                {m === "voice" ? "Voice" : "Type"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {mode === "voice" && (
          <View className="items-center py-8">
            {!isRecording && !audioUri && (
              <TouchableOpacity
                onPress={startRecording}
                className="w-24 h-24 bg-red-600 rounded-full items-center justify-center"
              >
                <Mic size={40} color="white" />
              </TouchableOpacity>
            )}

            {isRecording && (
              <TouchableOpacity
                onPress={stopRecording}
                className="w-24 h-24 bg-slate-700 rounded-full items-center justify-center border-4 border-red-500"
              >
                <StopCircle size={40} color="#ef4444" />
              </TouchableOpacity>
            )}

            {isRecording && (
              <Text className="text-red-400 mt-4">● Recording...</Text>
            )}

            {audioUri && !isRecording && (
              <View className="items-center">
                <View className="w-16 h-16 bg-green-600 rounded-full items-center justify-center mb-3">
                  <Mic size={28} color="white" />
                </View>
                <Text className="text-green-400 font-medium">
                  Recording saved
                </Text>
                <TouchableOpacity
                  onPress={() => setAudioUri(null)}
                  className="mt-2"
                >
                  <Text className="text-slate-400 text-sm">Re-record</Text>
                </TouchableOpacity>
              </View>
            )}

            {!audioUri && !isRecording && (
              <Text className="text-slate-500 text-sm mt-4">
                Tap to start recording
              </Text>
            )}
          </View>
        )}

        {mode === "text" && (
          <TextInput
            className="bg-slate-800 text-white p-4 rounded-2xl min-h-[160px] text-base"
            placeholder="Type your progress update here..."
            placeholderTextColor="#475569"
            multiline
            value={typedText}
            onChangeText={setTypedText}
            textAlignVertical="top"
          />
        )}

        <TouchableOpacity
          onPress={handleProcess}
          disabled={isProcessing}
          className={`p-5 rounded-2xl items-center mt-6 flex-row justify-center ${
            isProcessing ? "bg-slate-700" : "bg-blue-600"
          }`}
        >
          {isProcessing ? (
            <>
              <ActivityIndicator size="small" color="white" />
              <Text className="text-white font-bold text-lg ml-2">
                Analyzing with AI...
              </Text>
            </>
          ) : (
            <Text className="text-white font-bold text-lg">
              Process with AI →
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
