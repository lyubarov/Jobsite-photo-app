
export const transcriptionService = {
  async transcribe(input: {
    audioUri?: string | null;
    typedText?: string;
  }): Promise<{ transcript: string; wasMocked: boolean }> {
    if (!input.audioUri && input.typedText) {
      return { transcript: input.typedText.trim(), wasMocked: false };
    }

    if (input.audioUri) {
      await new Promise((r) => setTimeout(r, 1200));

      return {
        transcript:
          "Electrical rough-in on floor 3 is about 60% complete. " +
          "Conduit runs in the south corridor are done. " +
          "Waiting on switchgear delivery, expected Friday. " +
          "Inspector visit scheduled for next Monday. " +
          "No major blockers right now.",
        wasMocked: true,
      };
    }

    return { transcript: "", wasMocked: false };
  },
};
