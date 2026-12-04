// Makes a brand mockup with Gemini: sends the real logo as a reference image plus a scene prompt.
// Usage: node --env-file=.env.local scripts/gemini-mockup.mjs <logo.png> "<scene prompt>" <out.png> [model] [aspect]
// The key is read from GEMINI_API_KEY and is never printed.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

process.on("uncaughtException",(e)=>{console.error("ERROR:",e.message);setTimeout(()=>process.exit(1),50)});
const [logo, scene, out, model = "gemini-3.1-flash-image-preview", aspect = "1:1"] = process.argv.slice(2);
if (!logo || !scene || !out) throw new Error('Usage: gemini-mockup.mjs <logo.png> "<scene>" <out.png> [model] [aspect]');
if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is missing. Run with --env-file=.env.local");

const rules =
  "Use the attached logo exactly as it is: do not redraw, restyle, recolour, rotate or add letters to it. " +
  "Keep every shape and proportion identical. Do not invent any other text, names, UI copy or slogans; leave surfaces blank rather than adding words. " +
  "Photorealistic product photography, natural light, sharp focus.";

const mime = "image/png";
const body = {
  contents: [{ parts: [{ inlineData: { mimeType: mime, data: (await sharp(logo).trim().resize(1400,1400,{fit:"inside",withoutEnlargement:true}).flatten({background:"#ffffff"}).png().toBuffer()).toString("base64") } }, { text: `${scene}\n\n${rules}` }] }],
  generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: aspect } },
};

const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
  method: "POST",
  headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const json = await res.json();
if (json.error) throw new Error(`${json.error.status}: ${json.error.message}`);
const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
if (!part) throw new Error("No image returned: " + JSON.stringify(json.candidates?.[0]?.finishReason ?? json).slice(0, 300));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(part.inlineData.data, "base64"));
console.log("saved", out);
process.exit(0);
