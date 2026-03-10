import { extractStructuredLog } from "./services/extraction";
import { validateStructuredLog } from "./services/validation";

// extraction

test("detects Electrical trade from keywords", () => {
  const result = extractStructuredLog(
    "Electrical conduit on floor 3 is 60% complete.",
  );
  expect(result.trade).toBe("Electrical");
});

test("detects Blocked status and includes risk sentences", () => {
  const result = extractStructuredLog(
    "Work is blocked waiting on switchgear delivery. Delay expected until Friday.",
  );
  expect(result.status).toBe("Blocked");
  expect(result.risks.length).toBeGreaterThan(0);
});

test("extracts percent_complete from text", () => {
  const result = extractStructuredLog("Rough-in is about 75 percent done.");
  expect(result.percent_complete).toBe(75);
});

test("returns percent 100 when 'completed' keyword present and no number given", () => {
  const result = extractStructuredLog("All wiring is completed and done.");
  expect(result.percent_complete).toBe(100);
});

test("extracts tags from known keyword list", () => {
  const result = extractStructuredLog(
    "Switchgear rough-in inspection scheduled for Monday.",
  );
  expect(result.tags).toContain("switchgear");
  expect(result.tags).toContain("rough-in");
  expect(result.tags).toContain("inspection");
});

test("confidence is higher when more fields are detected", () => {
  const sparse = extractStructuredLog("Some work was done.");
  const rich = extractStructuredLog(
    "Electrical rough-in on floor 3 is 60% complete. " +
      "Waiting on switchgear delivery — delay risk. " +
      "Inspector visit scheduled Monday. Conduit and wire on site.",
  );
  expect(rich.confidence).toBeGreaterThan(sparse.confidence);
});

// validation

test("rejects log with missing progress_summary", () => {
  const result = validateStructuredLog({
    trade: "Electrical",
    status: "In Progress",
    percent_complete: 50,
    progress_summary: "",
    risks: [],
    next_steps: [],
    materials_on_site: [],
    tags: [],
    confidence: 0.8,
  });
  expect(result.valid).toBe(false);
  expect(result.errors.some((e) => e.includes("progress_summary"))).toBe(true);
});

test("rejects percent_complete outside 0–100", () => {
  const result = validateStructuredLog({
    trade: "GC",
    status: "In Progress",
    percent_complete: 150,
    progress_summary: "Work ongoing",
    risks: [],
    next_steps: [],
    materials_on_site: [],
    tags: [],
    confidence: 0.5,
  });
  expect(result.valid).toBe(false);
  expect(result.errors.some((e) => e.includes("percent_complete"))).toBe(true);
});

test("accepts a fully valid log", () => {
  const result = validateStructuredLog({
    trade: "Mechanical",
    status: "In Progress",
    percent_complete: 40,
    progress_summary: "HVAC duct installation in progress",
    risks: ["Material delay"],
    next_steps: ["Pressure test"],
    materials_on_site: ["Duct"],
    tags: ["hvac", "duct"],
    confidence: 0.75,
  });
  expect(result.valid).toBe(true);
  expect(result.errors).toHaveLength(0);
});
