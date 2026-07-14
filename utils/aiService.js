const axios = require("axios");

/**
 * Calls Google's Gemini API (generateContent).
 * messages: [{ role: "user" | "assistant", content: "..." }]
 *
 * Gemini uses "user" / "model" roles instead of "user" / "assistant",
 * and takes the message content as `parts`, so we convert the shape here.
 */
const callGemini = async (messages) => {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        contents,
        systemInstruction: {
          parts: [{ text: "You are a helpful, concise AI assistant." }],
        },
      },
      {
        headers: { "Content-Type": "application/json" },
        params: { key: process.env.GEMINI_API_KEY },
      }
    );

    const candidate = response.data.candidates?.[0];
    const text = candidate?.content?.parts?.map((p) => p.text).join("") || "";
    return text;
  } catch (err) {
    // Surface Gemini's actual error message (e.g. quota/rate limit details)
    // instead of a bare "Request failed with status code 429".
    const geminiMessage = err.response?.data?.error?.message;
    const status = err.response?.status;

    if (status === 429) {
      throw new Error(
        geminiMessage
          ? `Gemini rate limit/quota exceeded: ${geminiMessage}`
          : "Gemini rate limit exceeded. Wait a bit and try again, or check your quota in Google AI Studio."
      );
    }

    throw new Error(geminiMessage || err.message || "Gemini request failed");
  }
};

/**
 * Gets a response from the configured AI provider.
 * Currently wired to Gemini only.
 */
const getAIResponse = async (messages) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in the environment");
  }
  return callGemini(messages);
};

module.exports = { getAIResponse };
