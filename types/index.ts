export type TradeType = "Electrical" | "Mechanical" | "GC" | "Other";
export type StatusType =
  | "Not Started"
  | "In Progress"
  | "Blocked"
  | "Completed";

export interface StructuredLog {
  project?: string;
  area?: string;
  trade: TradeType;
  status: StatusType;
  progress_summary: string;
  risks: string[];
  next_steps: string[];
  materials_on_site: string[];
  percent_complete: number;
  tags: string[];
  confidence: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
}

export interface LogEntry {
  id: string;
  createdAt: string;
  photoUri: string | null;
  location: LocationData | null;
  locationEnabled: boolean;
  transcript: string;
  structured: StructuredLog;
  uploadStatus: "pending" | "uploaded" | "failed";
  uploadedTo?: string[];
}

export interface DestinationConnector {
  name: string;
  upload(
    media: { photoUri: string | null },
    metadata: LogEntry,
  ): Promise<UploadResult>;
}

export interface UploadResult {
  success: boolean;
  destination: string;
  remoteId?: string;
  error?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
