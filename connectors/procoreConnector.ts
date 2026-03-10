import { DestinationConnector, LogEntry, UploadResult } from "../types";

export const procoreConnector: DestinationConnector = {
  name: "Procore (mock)",

  async upload(
    media: { photoUri: string | null },
    metadata: LogEntry,
  ): Promise<UploadResult> {

    await new Promise((r) => setTimeout(r, 900 + Math.random() * 400));

    if (Math.random() < 0.1) {
      return {
        success: false,
        destination: procoreConnector.name,
        error: "Procore API: 503 Service Unavailable (simulated)",
      };
    }

    const procorePayload = {
      observation_item: {
        title: metadata.structured.progress_summary.slice(0, 100),
        trade: metadata.structured.trade,
        status: mapStatus(metadata.structured.status),
        location: metadata.structured.area ?? "Unspecified",
        description: metadata.transcript,
        assignee_id: null,
        due_date: null,
        custom_fields: {
          percent_complete: metadata.structured.percent_complete,
          tags: metadata.structured.tags,
          risks: metadata.structured.risks.join("; "),
          next_steps: metadata.structured.next_steps.join("; "),
          materials: metadata.structured.materials_on_site.join("; "),
          ai_confidence: metadata.structured.confidence,
        },
        attachments: media.photoUri ? [{ uri: media.photoUri }] : [],
        coordinates:
          metadata.locationEnabled && metadata.location
            ? {
                lat: metadata.location.latitude,
                lng: metadata.location.longitude,
              }
            : null,
      },
    };

    const mockRemoteId = `PROC-${Date.now()}-${Math.floor(Math.random() * 9999)}`;

    console.log(
      "[ProcoreConnector] Would POST:",
      JSON.stringify(procorePayload, null, 2),
    );

    return {
      success: true,
      destination: procoreConnector.name,
      remoteId: mockRemoteId,
    };
  },
};

function mapStatus(status: string): string {
  const map: Record<string, string> = {
    "Not Started": "initiated",
    "In Progress": "in_progress",
    Blocked: "ready_to_inspect",
    Completed: "closed",
  };
  return map[status] ?? "in_progress";
}
