import { httpConnector } from "@/connectors/httpConnector";
import { procoreConnector } from "@/connectors/procoreConnector";
import { useLogStore } from "@/store/useLogStore";
import { DestinationConnector, UploadResult } from "@/types";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  CheckCircle2,
  CloudOff,
  ExternalLink,
  RefreshCw,
  XCircle,
} from "lucide-react-native";
import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CONNECTORS: DestinationConnector[] = [httpConnector, procoreConnector];

type ConnectorState = {
  status: "idle" | "uploading" | "success" | "failed";
  result?: UploadResult;
};

export default function ExportScreen() {
  const router = useRouter();
  const { entryId } = useLocalSearchParams<{ entryId: string }>();
  const { entries, updateEntryStatus } = useLogStore();

  const entry = entries.find((e) => e.id === entryId);

  const [states, setStates] = useState<Record<string, ConnectorState>>(
    Object.fromEntries(CONNECTORS.map((c) => [c.name, { status: "idle" }])),
  );

  const upload = async (connector: DestinationConnector) => {
    if (!entry) return;

    setStates((s) => ({ ...s, [connector.name]: { status: "uploading" } }));

    const result = await connector.upload({ photoUri: entry.photoUri }, entry);

    setStates((s) => ({
      ...s,
      [connector.name]: {
        status: result.success ? "success" : "failed",
        result,
      },
    }));

    if (result.success) {
      const uploaded = Object.entries(states)
        .filter(([, v]) => v.status === "success")
        .map(([k]) => k)
        .concat(connector.name);

      updateEntryStatus(entry.id, "uploaded", uploaded);
    } else {
      updateEntryStatus(entry.id, "failed");
    }
  };

  const uploadAll = () => CONNECTORS.forEach(upload);

  if (!entry) {
    return (
      <SafeAreaView className="flex-1 bg-slate-900 items-center justify-center">
        <Text className="text-slate-400">Entry not found</Text>
      </SafeAreaView>
    );
  }

  const allDone = CONNECTORS.every((c) => states[c.name]?.status === "success");

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text className="text-white text-2xl font-bold mb-1">Export</Text>
        <Text className="text-slate-400 text-sm mb-6">
          Upload to external platforms
        </Text>

        <View className="bg-slate-800 rounded-2xl p-4 mb-6">
          <Text className="text-white font-semibold mb-1">
            {entry.structured.trade} — {entry.structured.status}
          </Text>
          <Text className="text-slate-400 text-sm mb-1">
            {entry.structured.percent_complete}% complete
          </Text>
          <Text className="text-slate-500 text-xs">{entry.createdAt}</Text>
          <View className="flex-row flex-wrap mt-2 gap-1">
            {entry.structured.tags.map((tag) => (
              <View key={tag} className="bg-slate-700 rounded-full px-2 py-0.5">
                <Text className="text-slate-300 text-xs">{tag}</Text>
              </View>
            ))}
          </View>
        </View>

        {CONNECTORS.map((connector) => {
          const state = states[connector.name];
          return (
            <View
              key={connector.name}
              className="bg-slate-800 rounded-2xl p-4 mb-3"
            >
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-white font-semibold">
                  {connector.name}
                </Text>
                {state.status === "success" && (
                  <CheckCircle2 size={20} color="#4ade80" />
                )}
                {state.status === "failed" && (
                  <XCircle size={20} color="#f87171" />
                )}
                {state.status === "uploading" && (
                  <ActivityIndicator size="small" color="#3b82f6" />
                )}
              </View>

              {state.status === "success" && state.result && (
                <Text className="text-green-400 text-sm mb-2">
                  ✓ Uploaded — ID: {state.result.remoteId}
                </Text>
              )}
              {state.status === "failed" && state.result?.error && (
                <Text className="text-red-400 text-sm mb-2">
                  ✗ {state.result.error}
                </Text>
              )}

              <TouchableOpacity
                onPress={() => upload(connector)}
                disabled={
                  state.status === "uploading" || state.status === "success"
                }
                className={`p-3 rounded-xl flex-row items-center justify-center ${
                  state.status === "success"
                    ? "bg-slate-700"
                    : state.status === "uploading"
                      ? "bg-slate-700"
                      : "bg-blue-600"
                }`}
              >
                {state.status === "failed" ? (
                  <>
                    <RefreshCw size={14} color="white" />
                    <Text className="text-white text-sm ml-2">Retry</Text>
                  </>
                ) : state.status === "success" ? (
                  <Text className="text-slate-400 text-sm">Uploaded</Text>
                ) : (
                  <>
                    <ExternalLink size={14} color="white" />
                    <Text className="text-white text-sm ml-2">Upload</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          );
        })}

        <TouchableOpacity
          onPress={uploadAll}
          className="bg-slate-700 p-4 rounded-2xl items-center mb-4 flex-row justify-center"
        >
          <ExternalLink size={16} color="#94a3b8" />
          <Text className="text-slate-300 font-medium ml-2">Upload to All</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            updateEntryStatus(entry.id, "pending");
            router.replace("/capture");
          }}
          className="p-4 rounded-2xl items-center mb-3 flex-row justify-center border border-slate-700"
        >
          <CloudOff size={16} color="#64748b" />
          <Text className="text-slate-500 ml-2">Save as Pending (offline)</Text>
        </TouchableOpacity>

        {allDone && (
          <TouchableOpacity
            onPress={() => router.replace("/capture")}
            className="bg-green-600 p-5 rounded-2xl items-center"
          >
            <Text className="text-white font-bold text-lg">
              ✓ Done — New Entry
            </Text>
          </TouchableOpacity>
        )}

        <View className="bg-slate-800 rounded-2xl p-4 mt-4 mb-8">
          <Text className="text-slate-400 text-xs font-mono mb-2">
            EXPORT PAYLOAD
          </Text>
          <Text className="text-slate-300 text-xs font-mono leading-relaxed">
            {JSON.stringify(
              {
                id: entry.id,
                createdAt: entry.createdAt,
                location: entry.locationEnabled ? entry.location : null,
                transcript: entry.transcript,
                structured: entry.structured,
              },
              null,
              2,
            )}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
