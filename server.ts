import { GoogleGenAI, Type } from "@google/genai";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";

// Enable body parsing for potentially large base64 images
const app = express();
app.use(express.json({ limit: "50mb" }));

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// API Routes
app.post("/api/extract-vocabulary", async (req, res) => {
  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64 in request body." });
    }

    // Strip out the data:image/jpeg;base64, prefix if present
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: "image/jpeg",
          },
        },
        "Extract English words or phrases from this image. For each distinct word or logical phrase found, provide: 1. The English word/phrase. 2. A natural Arabic translation. 3. A short, contextual English example sentence. Please ignore random non-word noise.",
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              english: {
                type: Type.STRING,
                description: "The extracted English word or phrase.",
              },
              arabic: {
                type: Type.STRING,
                description: "The Arabic translation of the word or phrase.",
              },
              example: {
                type: Type.STRING,
                description: "A short example sentence using the English word.",
              },
            },
            required: ["english", "arabic", "example"],
          },
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No text returned from Gemini API");
    }

    let parsedResult;
    try {
      parsedResult = JSON.parse(text.trim());
    } catch (e) {
      console.error("Failed to parse Gemini response as JSON", text);
      return res.status(500).json({ error: "Invalid JSON response from AI model." });
    }

    res.json(parsedResult);
  } catch (error) {
    console.error("Error extracting vocabulary:", error);
    res.status(500).json({
      error: "Failed to extract vocabulary. Please try again.",
      details: error instanceof Error ? error.message : String(error),
    });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
