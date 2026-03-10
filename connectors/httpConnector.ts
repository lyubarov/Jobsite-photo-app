import { DestinationConnector, LogEntry, UploadResult } from "../types";

const ENDPOINT_URL = "https://webhook.site/b519d739-facd-4380-a2e4-2ca13910baf3";

export const httpConnector: DestinationConnector = {
  name: "HTTP Webhook",

  async upload(
    media: { photoUri: string | null },
    metadata: LogEntry,
  ): Promise<UploadResult> {
    try {
      const payload = {
        id: metadata.id,
        createdAt: metadata.createdAt,
        location: metadata.locationEnabled ? metadata.location : null,
        transcript: metadata.transcript,
        structured: metadata.structured,
        photoUri: media.photoUri ?? null,
      };

      const response = await fetch(ENDPOINT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        return {
          success: false,
          destination: httpConnector.name,
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      return {
        success: true,
        destination: httpConnector.name,
        remoteId: response.headers.get("x-request-id") ?? metadata.id,
      };
    } catch (err: any) {
      return {
        success: false,
        destination: httpConnector.name,
        error: err?.message ?? "Network error",
      };
    }
  },
};
