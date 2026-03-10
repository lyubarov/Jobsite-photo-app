import { validateStructuredLog } from "@/services/validation";
import { useLogStore } from "@/store/useLogStore";
import { StatusType, StructuredLog, TradeType } from "@/types";
import { useRouter } from "expo-router";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft
} from "lucide-react-native";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const TRADES: TradeType[] = ["Electrical", "Mechanical", "GC", "Other"];
const STATUSES: StatusType[] = [
  "Not Started",
  "In Progress",
  "Blocked",
  "Completed",
];

function FieldLabel({
  label,
  required,
}: {
  label: string;
  required?: boolean;
}) {
  return (
    <Text className="text-slate-400 text-xs font-medium mb-1 uppercase tracking-wide">
      {label} {required && <Text className="text-red-400">*</Text>}
    </Text>
  );
}

export default function ReviewScreen() {
  const router = useRouter();
  const { draft, setDraftStructured, commitDraft } = useLogStore();
  const structured = draft?.structured;

  const [fields, setFields] = useState<StructuredLog>(
    structured ?? {
      trade: "Other",
      status: "In Progress",
      progress_summary: "",
      risks: [],
      next_steps: [],
      materials_on_site: [],
      percent_complete: 0,
      tags: [],
      confidence: 0,
    },
  );
  const [errors, setErrors] = useState<string[]>([]);

  const update = (key: keyof StructuredLog, value: any) =>
    setFields((f) => ({ ...f, [key]: value }));

  const updateArray = (key: keyof StructuredLog, value: string) =>
    update(
      key,
      value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    );

  const handleSubmit = () => {
    const result = validateStructuredLog(fields);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors([]);
    setDraftStructured(fields);
    const entry = commitDraft();
    if (!entry) {
      Alert.alert("Error", "Failed to save entry.");
      return;
    }
    router.push(`/export?entryId=${entry.id}`);
  };

  const confidence = fields.confidence ?? 0;

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View className="flex-row items-center gap-2">
          <Pressable onPress={() => router.back()}>
            <ChevronLeft size={24} color="white" />
          </Pressable>
          <Text className="text-white text-2xl font-bold mb-1">
            Review & Edit
          </Text>
        </View>
        <View
          className={`flex-row items-center p-3 rounded-xl mb-5 ${
            confidence >= 0.7
              ? "bg-green-900/50 border border-green-700"
              : confidence >= 0.4
                ? "bg-yellow-900/50 border border-yellow-700"
                : "bg-red-900/50 border border-red-700"
          }`}
        >
          {confidence >= 0.7 ? (
            <CheckCircle2 size={16} color="#4ade80" />
          ) : (
            <AlertCircle size={16} color="#fbbf24" />
          )}
          <Text className="text-slate-300 text-sm ml-2">
            AI confidence:{" "}
            <Text className="font-bold text-white">
              {Math.round(confidence * 100)}%
            </Text>
            {confidence < 0.6 && " — please review fields carefully"}
          </Text>
        </View>

        {errors.length > 0 && (
          <View className="bg-red-900/50 border border-red-700 rounded-xl p-3 mb-4">
            {errors.map((e, i) => (
              <Text key={i} className="text-red-300 text-sm">
                • {e}
              </Text>
            ))}
          </View>
        )}

        {draft?.transcript && (
          <View className="bg-slate-800 rounded-xl p-3 mb-5">
            <FieldLabel label="Transcript" />
            <Text className="text-slate-300 text-sm leading-relaxed">
              {draft.transcript}
            </Text>
          </View>
        )}

        <View className="mb-4">
          <FieldLabel label="Progress Summary" required />
          <TextInput
            className="bg-slate-800 text-white p-3 rounded-xl"
            multiline
            value={fields.progress_summary}
            onChangeText={(v) => update("progress_summary", v)}
            placeholder="What was accomplished?"
            placeholderTextColor="#475569"
          />
        </View>

        <View className="mb-4">
          <FieldLabel label="Trade" required />
          <View className="flex-row flex-wrap gap-2">
            {TRADES.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => update("trade", t)}
                className={`px-4 py-2 rounded-full ${fields.trade === t ? "bg-blue-600" : "bg-slate-700"}`}
              >
                <Text
                  className={
                    fields.trade === t
                      ? "text-white font-semibold"
                      : "text-slate-400"
                  }
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="mb-4">
          <FieldLabel label="Status" required />
          <View className="flex-row flex-wrap gap-2">
            {STATUSES.map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => update("status", s)}
                className={`px-4 py-2 rounded-full ${fields.status === s ? "bg-blue-600" : "bg-slate-700"}`}
              >
                <Text
                  className={
                    fields.status === s
                      ? "text-white font-semibold"
                      : "text-slate-400"
                  }
                >
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="mb-4">
          <FieldLabel label="Percent Complete" required />
          <View className="flex-row items-center bg-slate-800 rounded-xl p-3">
            <TextInput
              className="text-white text-xl font-bold w-16 text-center"
              keyboardType="numeric"
              value={String(fields.percent_complete)}
              onChangeText={(v) => {
                const n = parseInt(v, 10);
                if (!isNaN(n))
                  update("percent_complete", Math.min(100, Math.max(0, n)));
              }}
            />
            <Text className="text-slate-400 text-xl ml-1">%</Text>
            <View className="flex-1 ml-4 bg-slate-700 h-2 rounded-full overflow-hidden">
              <View
                className="bg-blue-500 h-full rounded-full"
                style={{ width: `${fields.percent_complete}%` }}
              />
            </View>
          </View>
        </View>

        <View className="mb-4">
          <FieldLabel label="Risks (comma separated)" />
          <TextInput
            className="bg-slate-800 text-white p-3 rounded-xl"
            value={fields.risks.join(", ")}
            onChangeText={(v) => updateArray("risks", v)}
            placeholder="e.g. Delivery delay, weather"
            placeholderTextColor="#475569"
          />
        </View>

        <View className="mb-4">
          <FieldLabel label="Next Steps (comma separated)" />
          <TextInput
            className="bg-slate-800 text-white p-3 rounded-xl"
            value={fields.next_steps.join(", ")}
            onChangeText={(v) => updateArray("next_steps", v)}
            placeholder="e.g. Inspector visit Monday"
            placeholderTextColor="#475569"
          />
        </View>

        <View className="mb-4">
          <FieldLabel label="Materials on Site (comma separated)" />
          <TextInput
            className="bg-slate-800 text-white p-3 rounded-xl"
            value={fields.materials_on_site.join(", ")}
            onChangeText={(v) => updateArray("materials_on_site", v)}
            placeholder="e.g. Conduit, wire"
            placeholderTextColor="#475569"
          />
        </View>

        <View className="mb-6">
          <FieldLabel label="Tags (comma separated)" />
          <TextInput
            className="bg-slate-800 text-white p-3 rounded-xl"
            value={fields.tags.join(", ")}
            onChangeText={(v) => updateArray("tags", v)}
            placeholder="e.g. rough-in, switchgear"
            placeholderTextColor="#475569"
          />
        </View>

        <TouchableOpacity
          onPress={handleSubmit}
          className="bg-blue-600 p-5 rounded-2xl items-center mb-8"
        >
          <Text className="text-white font-bold text-lg">Save & Export →</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
