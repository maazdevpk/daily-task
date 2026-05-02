import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const ai = new GoogleGenAI({ apiKey: apiKey || '' });

export const MODELS = {
  text: "gemini-3-flash-preview",
  vision: "gemini-3-flash-preview",
};
