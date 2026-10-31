import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const analysisSchema = z.object({
  detectedLanguage: z.string(),
  languageConfidence: z.number().min(0).max(1),
  translation: z.string(),
  emotion: z.string(),
  emotionConfidence: z.number().min(0).max(1),
  emotionCategory: z.string(),
  prosody: z.object({
    rate: z.string(),
    pitch: z.string(),
    tone: z.string(),
    pauses: z.string(),
  }),
});
export type Analysis = z.infer<typeof analysisSchema>;

const analyzeInput = z.object({
  text: z.string().min(1).max(5000),
  targetLang: z.enum(["English", "Telugu", "Hindi"]),
});

export const analyzeText = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => analyzeInput.parse(data))
  .handler(async ({ data }) => {
    const [{ streamText, Output }, { createLovableGatewayProvider }] = await Promise.all([
      import("ai"),
      import("./ai-gateway.server"),
    ]);
    const provider = createLovableGatewayProvider();
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system:
        "You are VOXNOVA's language intelligence engine. Analyze the user's text and return structured JSON. " +
        "Detect the source language (handle mixed-language input by naming the dominant language and lowering languageConfidence). " +
        "Translate the text into the requested target language, preserving the original emotional meaning and tone. " +
        "If the text is already in the target language, return it unchanged as the translation. " +
        "Detect the dominant emotion (e.g. joy, sadness, anger, fear, surprise, neutral), its high-level category " +
        "(positive, negative, or neutral), and an honest confidence score between 0 and 1 — never invent certainty. " +
        "Finally, describe the prosody a speech engine should use: rate (slow/medium/fast), pitch (low/medium/high), " +
        "tone (a short phrase), and pauses (a short phrase).",
      prompt: `Target language: ${data.targetLang}\n\nText:\n${data.text}`,
      output: Output.object({ schema: analysisSchema }),
      providerOptions: {
        openai: {
          store: false,
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    for await (const _ of result.partialOutputStream) {
      // drain the stream server-side; only the final object is returned
    }
    return await result.output;
  });

const synthInput = z.object({
  text: z.string().min(1).max(5000),
  voiceId: z.string().optional(),
});

const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMaL"; // Sarah — multilingual

export const synthesizeSpeech = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => synthInput.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env["ELEVENLABS_API_KEY"];
    if (!apiKey) {
      throw new Error("The voice service is not connected to this app yet.");
    }
    const voiceId = data.voiceId || DEFAULT_VOICE_ID;
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: data.text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.5,
            use_speaker_boost: true,
          },
        }),
      },
    );
    if (!response.ok) {
      const err = await response.text();
      console.error(`ElevenLabs TTS failed [${response.status}]: ${err}`);
      throw new Error(`Speech generation failed (${response.status}). Please try again.`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return { audioBase64: btoa(binary), mimeType: "audio/mpeg" };
  });
