// Gemini Live uses two different WebSocket protocols. Keep the Google key on
// Google's endpoint and the OpenRouter bearer token on OpenRouter's endpoint.
const { tool } = require("./commands");
const { instructions } = require("./realtime");

function prompt(preferences) {
  return (
    instructions +
    '\nYou receive a live desktop view. Wait for a spoken or typed request. Never act on a screen change alone. Call desktop immediately without narration. Wait for its result and the new screen before the next batch. STRICT TRUTHFULNESS RULE: NEVER lie or guess. Never claim an app was closed, maximized, minimized, opened, or clicked unless verified by the tool output, [Open windows], or the updated screenshot. If an action failed or the app still appears in [Open windows], tell the user the exact truth (e.g. it did not close yet) and either retry with window/shell or explain honestly. ALWAYS check running or minimized apps using action "window" (op: "list") or [Open windows] — screenshots do not show minimized windows. For maximizing, minimizing, focusing, restoring, or closing windows, ALWAYS use action "window" (op: "maximize" | "minimize" | "focus" | "restore" | "close") or shortcut "meta+up" instead of trying to click small titlebar icons. When asked to open a Chrome profile or any Desktop shortcut (.lnk), check Persistent memory (MEMORY.md) or list C:\\Users\\sivab\\OneDrive\\Desktop\\*.lnk via action "shell" and launch it directly (e.g. Invoke-Item "C:\\Users\\sivab\\OneDrive\\Desktop\\sivabhargavram - Chrome.lnk"). For UI clicks, prefer ref ("@N" from Interactive UI controls) or exact [x, y] coordinates, or use action "shell" (supports "powershell", "bash", "cmd") whenever running a script/command or managing apps/files is faster and more reliable. After calling open, wait for the new app window to appear on screen before typing, pressing keys, or clicking inside it. For a single action, call the tool once. Do not repeat a scroll, keypress, click or label while the interface is updating. When the user asks you to remember something, keep something in mind, or mentions ongoing project context to recall across restarts, save a concise note using the desktop tool action "remember" (effect "none"). After success reply with one short sentence in a calm, polite British AI butler tone (like Jarvis).\nUser preferences: ' +
    (preferences || "")
  );
}

function google(key, model, preferences) {
  return {
    url:
      "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=" +
      encodeURIComponent(key),
    rate: 16000,
    setup: (handle) => ({
      setup: {
        model: "models/" + model,
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Charon" },
            },
          },
        },
        systemInstruction: { parts: [{ text: prompt(preferences) }] },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        realtimeInputConfig: {
          automaticActivityDetection: { silenceDurationMs: 260 },
        },
        contextWindowCompression: { slidingWindow: {} },
        sessionResumption: handle ? { handle } : {},
        tools: [
          {
            functionDeclarations: [
              {
                name: tool.name,
                description: tool.description,
                parametersJsonSchema: tool.parameters,
                behavior: "NON_BLOCKING",
              },
            ],
          },
        ],
      },
    }),
    audio: (data) => ({
      realtimeInput: { audio: { mimeType: "audio/pcm;rate=16000", data } },
    }),
    image: (data) => ({
      realtimeInput: { video: { mimeType: "image/jpeg", data } },
    }),
    // Realtime audio/video streams can be reordered. For a typed command,
    // deliver the exact screen and prompt together as an ordered user turn.
    text: (text, data) => [
      {
        clientContent: {
          turns: [
            {
              role: "user",
              parts: [
                { inlineData: { mimeType: "image/jpeg", data } },
                { text },
              ],
            },
          ],
          turnComplete: true,
        },
      },
    ],
    results: (calls, data, finished = false) => {
      if (finished) for (const call of calls) call.scheduling = "SILENT";
      else
        calls.at(-1).parts = [{ inlineData: { mimeType: "image/jpeg", data } }];
      return [{ toolResponse: { functionResponses: calls } }];
    },
    read(e) {
      const content = e.serverContent;
      const audio = (content?.modelTurn?.parts || [])
        .filter(
          (p) =>
            p?.inlineData?.data &&
            /^audio\/pcm/i.test(p.inlineData.mimeType || ""),
        )
        .map((p) => ({
          data: p.inlineData.data,
          rate:
            Number(/rate=(\d+)/i.exec(p.inlineData.mimeType || "")?.[1]) ||
            24000,
        }));
      return {
        ready: !!e.setupComplete,
        resume: e.sessionResumptionUpdate,
        renew: !!e.goAway,
        started: e.voiceActivity?.type === "ACTIVITY_START",
        spoken:
          e.voiceActivity?.type === "ACTIVITY_END" ||
          !!content?.inputTranscription?.text?.trim(),
        transcript: content?.inputTranscription?.text,
        interrupted: content?.interrupted,
        cancelled: e.toolCallCancellation?.ids,
        delta: content?.outputTranscription?.text,
        audio: audio.length ? audio : undefined,
        calls: e.toolCall?.functionCalls,
        done:
          content?.turnComplete && content.interactionStatus !== "IN_PROGRESS",
        error: !!e.error,
      };
    },
  };
}

function router(key, model, preferences) {
  const item = (item) => ({ type: "conversation.item.create", item });
  const message = (part) =>
    item({ type: "message", role: "user", content: [part] });
  const respond = { type: "response.create" };
  return {
    url:
      "wss://openrouter.ai/api/alpha/realtime?model=" +
      encodeURIComponent(model),
    headers: { Authorization: "Bearer " + key, "X-Title": "Opensky" },
    rate: 24000,
    setup: () => ({
      type: "session.update",
      session: {
        type: "realtime",
        output_modalities: ["audio"],
        instructions: prompt(preferences),
        tools: [tool],
        audio: {
          input: {
            format: { type: "audio/pcm", rate: 24000 },
            turn_detection: { type: "server_vad", silence_duration_ms: 260 },
          },
        },
      },
    }),
    audio: (audio) => ({ type: "input_audio_buffer.append", audio }),
    image: (data) =>
      message({
        type: "input_image",
        image_url: "data:image/jpeg;base64," + data,
      }),
    text: (text) => [message({ type: "input_text", text }), respond],
    results: (calls, _data, finished = false) => [
      ...calls.map((c) =>
        item({
          type: "function_call_output",
          call_id: c.id,
          output: c.response.output,
        }),
      ),
      ...(finished ? [] : [respond]),
    ],
    read(e) {
      switch (e.type) {
        case "session.created":
          return { setup: true };
        case "session.updated":
          return { ready: true };
        case "input_audio_buffer.speech_started":
          return { started: true };
        case "input_audio_buffer.speech_stopped":
          return { spoken: true };
        case "conversation.item.input_audio_transcription.completed":
          return { spoken: !!e.transcript?.trim(), transcript: e.transcript };
        case "response.output_audio_transcript.delta":
        case "response.output_text.delta":
          return { delta: e.delta };
        case "response.done": {
          if (e.response.status === "cancelled") return { interrupted: true };
          if (e.response.status !== "completed") return { error: true };
          const calls = e.response.output?.filter(
            (i) => i.type === "function_call",
          );
          if (!calls?.length) return { done: true };
          return {
            calls: calls.map((c) => ({
              id: c.call_id,
              name: c.name,
              args: c.status === "completed" ? JSON.parse(c.arguments) : null,
            })),
          };
        }
        case "error":
          return { error: true };
        case "openrouter.session.cost":
          return { cost: e.cost_dollars };
        default:
          return {};
      }
    },
  };
}
module.exports = { google, router };
