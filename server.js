const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const port = Number(process.env.PORT || 4173);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml"
};

const HF_DETECTION_MODEL = process.env.HF_DETECTION_MODEL || "IDEA-Research/grounding-dino-base";
const HF_TOKEN = process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN || "";
const HF_API_URL = process.env.HF_API_URL || `https://api-inference.huggingface.co/models/${HF_DETECTION_MODEL}`;
const HF_TIMEOUT_MS = Number(process.env.HF_TIMEOUT_MS || 45000);
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_API_URL = process.env.GEMINI_API_URL || `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 60000);

const foodCandidateLabels = [
  "milk carton",
  "milk jug",
  "juice bottle",
  "orange juice bottle",
  "water bottle",
  "soda can",
  "sparkling water can",
  "kombucha bottle",
  "yogurt cup",
  "yogurt tub",
  "egg carton",
  "cheese package",
  "shredded cheese bag",
  "butter",
  "cream cheese tub",
  "deli meat package",
  "raw meat package",
  "apple",
  "green apple",
  "red apple",
  "orange",
  "lemon",
  "lime",
  "banana",
  "carrot",
  "bell pepper",
  "lettuce",
  "romaine lettuce",
  "spinach",
  "leafy greens",
  "salad greens bag",
  "strawberries",
  "berries",
  "blueberries",
  "raspberries",
  "grapes",
  "tomato",
  "cherry tomatoes",
  "pepper",
  "cucumber",
  "avocado",
  "cauliflower",
  "broccoli",
  "condiment bottle",
  "ketchup bottle",
  "mustard bottle",
  "salad dressing bottle",
  "ranch dressing bottle",
  "hot sauce bottle",
  "soy sauce bottle",
  "mayonnaise jar",
  "jar",
  "pickle jar",
  "jam jar",
  "sauce jar",
  "leftovers container",
  "plastic container",
  "clear storage bin",
  "food package",
  "snack pouch",
  "unknown container"
];

const categoryByLabel = {
  "milk carton": "dairy",
  "milk jug": "dairy",
  "yogurt cup": "dairy",
  "yogurt tub": "dairy",
  "egg carton": "dairy",
  "cheese package": "dairy",
  "shredded cheese bag": "dairy",
  "butter": "dairy",
  "cream cheese tub": "dairy",
  "deli meat package": "meat_or_seafood",
  "raw meat package": "meat_or_seafood",
  "juice bottle": "drink",
  "orange juice bottle": "drink",
  "water bottle": "drink",
  "soda can": "drink",
  "sparkling water can": "drink",
  "kombucha bottle": "drink",
  "apple": "produce",
  "green apple": "produce",
  "red apple": "produce",
  "orange": "produce",
  "lemon": "produce",
  "lime": "produce",
  "banana": "produce",
  "carrot": "produce",
  "bell pepper": "produce",
  "lettuce": "produce",
  "romaine lettuce": "produce",
  "spinach": "produce",
  "leafy greens": "produce",
  "salad greens bag": "produce",
  "strawberries": "produce",
  "berries": "produce",
  "blueberries": "produce",
  "raspberries": "produce",
  "grapes": "produce",
  "tomato": "produce",
  "cherry tomatoes": "produce",
  "pepper": "produce",
  "cucumber": "produce",
  "avocado": "produce",
  "cauliflower": "produce",
  "broccoli": "produce",
  "condiment bottle": "condiment",
  "ketchup bottle": "condiment",
  "mustard bottle": "condiment",
  "salad dressing bottle": "condiment",
  "ranch dressing bottle": "condiment",
  "hot sauce bottle": "condiment",
  "soy sauce bottle": "condiment",
  "mayonnaise jar": "condiment",
  "jar": "condiment",
  "pickle jar": "condiment",
  "jam jar": "condiment",
  "sauce jar": "condiment",
  "leftovers container": "leftovers",
  "plastic container": "container",
  "clear storage bin": "container",
  "food package": "packaged_food",
  "snack pouch": "packaged_food",
  "unknown container": "container"
};

const unitByLabel = {
  "milk carton": "carton",
  "milk jug": "jug",
  "juice bottle": "bottle",
  "orange juice bottle": "bottle",
  "water bottle": "bottle",
  "soda can": "can",
  "sparkling water can": "can",
  "kombucha bottle": "bottle",
  "yogurt cup": "cup",
  "yogurt tub": "tub",
  "egg carton": "carton",
  "cheese package": "package",
  "shredded cheese bag": "bag",
  "butter": "package",
  "cream cheese tub": "tub",
  "deli meat package": "package",
  "raw meat package": "package",
  "condiment bottle": "bottle",
  "ketchup bottle": "bottle",
  "mustard bottle": "bottle",
  "salad dressing bottle": "bottle",
  "ranch dressing bottle": "bottle",
  "hot sauce bottle": "bottle",
  "soy sauce bottle": "bottle",
  "jar": "jar",
  "pickle jar": "jar",
  "mayonnaise jar": "jar",
  "jam jar": "jar",
  "sauce jar": "jar",
  "leftovers container": "container",
  "plastic container": "container",
  "clear storage bin": "bin",
  "food package": "package",
  "snack pouch": "pouch",
  "unknown container": "container"
};

const labelAliases = {
  "milk bottle": "milk jug",
  "gallon milk": "milk jug",
  "milk": "milk jug",
  "orange juice": "orange juice bottle",
  "juice": "juice bottle",
  "water": "water bottle",
  "soda": "soda can",
  "yogurt": "yogurt cup",
  "eggs": "egg carton",
  "egg tray": "egg carton",
  "cheese": "cheese package",
  "shredded cheese": "shredded cheese bag",
  "lunch meat": "deli meat package",
  "deli meat": "deli meat package",
  "meat package": "raw meat package",
  "green produce": "leafy greens",
  "leafy produce": "leafy greens",
  "lettuce head": "lettuce",
  "romaine": "romaine lettuce",
  "red pepper": "bell pepper",
  "green pepper": "bell pepper",
  "yellow pepper": "bell pepper",
  "strawberry": "strawberries",
  "blueberry": "blueberries",
  "raspberry": "raspberries",
  "grape bunch": "grapes",
  "cherry tomato": "cherry tomatoes",
  "tomatoes": "tomato",
  "condiment": "condiment bottle",
  "dressing": "salad dressing bottle",
  "ranch": "ranch dressing bottle",
  "hot sauce": "hot sauce bottle",
  "soy sauce": "soy sauce bottle",
  "mayonnaise": "mayonnaise jar",
  "mayo": "mayonnaise jar",
  "pickles": "pickle jar",
  "jam": "jam jar",
  "sauce": "sauce jar",
  "leftovers": "leftovers container",
  "food container": "leftovers container",
  "storage container": "plastic container",
  "takeout container": "leftovers container"
};

const categoryKeywordMap = [
  { category: "dairy", terms: ["milk", "yogurt", "cheese", "butter", "cream", "egg"] },
  { category: "meat_or_seafood", terms: ["meat", "chicken", "turkey", "ham", "beef", "fish", "salmon", "shrimp", "sausage", "pepperoni"] },
  { category: "drink", terms: ["juice", "water", "soda", "kombucha", "tea", "coffee", "drink", "beverage"] },
  { category: "produce", terms: ["apple", "orange", "lemon", "lime", "banana", "carrot", "lettuce", "spinach", "greens", "strawber", "berr", "grape", "tomato", "pepper", "cucumber", "avocado", "cauliflower", "broccoli", "produce", "vegetable", "fruit"] },
  { category: "condiment", terms: ["condiment", "ketchup", "mustard", "dressing", "ranch", "hot sauce", "soy sauce", "mayonnaise", "mayo", "pickle", "jam", "sauce", "sriracha"] },
  { category: "leftovers", terms: ["leftover", "takeout"] },
  { category: "packaged_food", terms: ["package", "pouch", "snack", "bag", "wrap"] },
  { category: "container", terms: ["container", "bin", "tub", "jar"] }
];

const unitKeywordMap = [
  { unit: "carton", terms: ["carton", "eggs"] },
  { unit: "jug", terms: ["jug", "gallon"] },
  { unit: "bottle", terms: ["bottle", "juice", "water", "kombucha", "dressing", "ketchup", "mustard", "sauce"] },
  { unit: "can", terms: ["can", "soda"] },
  { unit: "jar", terms: ["jar", "pickle", "jam", "mayonnaise"] },
  { unit: "bag", terms: ["bag", "greens", "lettuce", "spinach", "cheese"] },
  { unit: "package", terms: ["package", "meat", "cheese", "snack"] },
  { unit: "container", terms: ["container", "leftover"] },
  { unit: "tub", terms: ["tub", "yogurt", "cream"] }
];

const geminiCategories = [
  "produce",
  "dairy",
  "meat_or_seafood",
  "drink",
  "condiment",
  "packaged_food",
  "leftovers",
  "frozen_food",
  "container",
  "unknown"
];

const geminiVisibility = ["clear", "partial", "blocked", "uncertain"];
const geminiQuantityTypes = [
  "exact_visible_count",
  "estimated_visible_count",
  "at_least_count",
  "package_count",
  "unknown_quantity"
];

const geminiDetectionSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          category: { type: "string", enum: geminiCategories },
          confidence: { type: "number" },
          visibility: { type: "string", enum: geminiVisibility },
          bounding_box: {
            type: "object",
            additionalProperties: false,
            properties: {
              x: { type: "number" },
              y: { type: "number" },
              width: { type: "number" },
              height: { type: "number" }
            },
            required: ["x", "y", "width", "height"]
          },
          quantity: {
            type: "object",
            additionalProperties: false,
            properties: {
              value: { type: ["number", "null"] },
              unit: { type: "string" },
              type: { type: "string", enum: geminiQuantityTypes }
            },
            required: ["value", "unit", "type"]
          },
          evidence: { type: "string" },
          notes: { type: "string" }
        },
        required: ["name", "category", "confidence", "visibility", "bounding_box", "quantity", "evidence", "notes"]
      }
    },
    uncertainty_notes: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: ["items", "uncertainty_notes"]
};

const seedDetections = [
  {
    label: "milk carton",
    category: "dairy",
    confidence: 0.94,
    visibility: "clear",
    bounding_box: { x: 0.08, y: 0.15, width: 0.19, height: 0.29 },
    quantity: { value: 1, unit: "carton", type: "exact_visible_count" },
    evidence: "Tall carton shape in the upper shelf area",
    notes: "Label appears visible enough for a high-confidence dairy item.",
    source: ["object_detection", "ocr"]
  },
  {
    label: "egg carton",
    category: "dairy",
    confidence: 0.86,
    visibility: "partial",
    bounding_box: { x: 0.34, y: 0.47, width: 0.26, height: 0.16 },
    quantity: { value: 1, unit: "carton", type: "package_count" },
    evidence: "Rectangular carton visible on a shelf",
    notes: "Individual eggs are not fully countable, so this is counted as one package.",
    source: ["object_detection"]
  },
  {
    label: "apple",
    category: "produce",
    confidence: 0.88,
    visibility: "clear",
    bounding_box: { x: 0.1, y: 0.63, width: 0.23, height: 0.18 },
    quantity: { value: 3, unit: "apples", type: "exact_visible_count" },
    evidence: "Three round produce items are visible",
    notes: "Count only includes clearly visible apples.",
    source: ["object_detection"]
  },
  {
    label: "yogurt cup",
    category: "dairy",
    confidence: 0.82,
    visibility: "clear",
    bounding_box: { x: 0.63, y: 0.46, width: 0.18, height: 0.16 },
    quantity: { value: 2, unit: "cups", type: "exact_visible_count" },
    evidence: "Two small cups grouped together",
    notes: "Cups are separated enough to count.",
    source: ["object_detection", "ocr"]
  },
  {
    label: "ketchup bottle",
    category: "condiment",
    confidence: 0.9,
    visibility: "clear",
    bounding_box: { x: 0.74, y: 0.17, width: 0.13, height: 0.31 },
    quantity: { value: 1, unit: "bottle", type: "exact_visible_count" },
    evidence: "Red condiment bottle silhouette",
    notes: "Bottle is visible from top to bottom.",
    source: ["object_detection", "ocr"]
  },
  {
    label: "leafy greens",
    category: "produce",
    confidence: 0.76,
    visibility: "partial",
    bounding_box: { x: 0.41, y: 0.64, width: 0.24, height: 0.19 },
    quantity: { value: 1, unit: "bag", type: "package_count" },
    evidence: "Green produce mass in packaging",
    notes: "Individual leaves are not counted.",
    source: ["object_detection"]
  },
  {
    label: "juice bottle",
    category: "drink",
    confidence: 0.84,
    visibility: "clear",
    bounding_box: { x: 0.16, y: 0.34, width: 0.15, height: 0.23 },
    quantity: { value: 1, unit: "bottle", type: "exact_visible_count" },
    evidence: "Bottle shape with drink-like fill color",
    notes: "Counted as a visible drink container.",
    source: ["object_detection"]
  },
  {
    label: "unknown plastic container",
    category: "container",
    confidence: 0.51,
    visibility: "uncertain",
    bounding_box: { x: 0.59, y: 0.66, width: 0.26, height: 0.18 },
    quantity: { value: 1, unit: "container", type: "exact_visible_count" },
    evidence: "Closed translucent container",
    notes: "Contents are not visible, so the app avoids guessing.",
    source: ["object_detection"]
  }
];

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 12_000_000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function dataUrlToBuffer(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl || "");
  if (!match) {
    throw new Error("Invalid image data URL.");
  }
  return {
    mime: match[1],
    bytes: Buffer.from(match[2], "base64")
  };
}

function normalizeModelLabel(label) {
  const cleaned = String(label || "")
    .toLowerCase()
    .replace(/[()]/g, " ")
    .replace(/\b(possible|candidate|visible|likely|probably|maybe|item|object)\b/g, " ")
    .replace(/\b(a|an|the)\b/g, " ")
    .replace(/\s+or\s+.+$/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "unknown item";
  return labelAliases[cleaned] || cleaned;
}

function isVagueLabel(label) {
  const normalized = normalizeModelLabel(label);
  if (["unknown container", "leftovers container", "plastic container", "food package"].includes(normalized)) {
    return false;
  }

  return [
    "unknown item",
    "food",
    "produce",
    "fruit",
    "vegetable",
    "package",
    "container",
    "bottle",
    "jar",
    "cup",
    "red produce",
    "green produce"
  ].includes(normalized);
}

function categoryFor(label) {
  const normalized = normalizeModelLabel(label);
  if (categoryByLabel[normalized]) return categoryByLabel[normalized];

  const match = categoryKeywordMap.find(group => group.terms.some(term => normalized.includes(term)));
  if (match) return match.category;

  return "unknown";
}

function unitFor(label) {
  const normalized = normalizeModelLabel(label);
  if (unitByLabel[normalized]) return unitByLabel[normalized];

  const match = unitKeywordMap.find(group => group.terms.some(term => normalized.includes(term)));
  if (match) return match.unit;

  return categoryFor(normalized) === "produce" ? "item" : "item";
}

function normalizeHfBox(box, width, height) {
  const xmin = Number(box?.xmin ?? box?.x ?? box?.left ?? 0);
  const ymin = Number(box?.ymin ?? box?.y ?? box?.top ?? 0);
  const xmax = Number(box?.xmax ?? (box?.width !== undefined ? xmin + Number(box.width) : xmin));
  const ymax = Number(box?.ymax ?? (box?.height !== undefined ? ymin + Number(box.height) : ymin));

  return {
    x: Number(clamp(xmin / width, 0, 0.98).toFixed(4)),
    y: Number(clamp(ymin / height, 0, 0.98).toFixed(4)),
    width: Number(clamp((xmax - xmin) / width, 0.02, 0.98).toFixed(4)),
    height: Number(clamp((ymax - ymin) / height, 0.02, 0.98).toFixed(4))
  };
}

function overlapRatio(a, b) {
  const left = Math.max(a.x, b.x);
  const top = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  const overlap = Math.max(0, right - left) * Math.max(0, bottom - top);
  const smaller = Math.min(a.width * a.height, b.width * b.height);
  return smaller ? overlap / smaller : 0;
}

function mergeDuplicateBoxes(detections) {
  return detections
    .sort((a, b) => b.confidence - a.confidence)
    .filter((item, index, all) => {
      return !all.slice(0, index).some(other => {
        const sameLabel = other.label === item.label || other.category === item.category;
        return sameLabel && overlapRatio(other.bounding_box, item.bounding_box) > 0.62;
      });
    });
}

function normalizeHfDetections(raw, photo, photoIndex) {
  const width = Number(photo.analysis_width || photo.width || 1);
  const height = Number(photo.analysis_height || photo.height || 1);
  const rows = Array.isArray(raw) ? raw : raw?.detections || raw?.predictions || [];

  const detections = rows
    .map((item, index) => {
      const label = normalizeModelLabel(item.label || item.entity || item.class || "unknown item");
      const confidence = Number(item.score ?? item.confidence ?? 0);
      const boundingBox = normalizeHfBox(item.box || item.bbox || item.bounding_box, width, height);
      const category = categoryFor(label);

      if (!item.box && !item.bbox && !item.bounding_box) return null;
      if (confidence < 0.18) return null;
      if (boundingBox.width * boundingBox.height < 0.002) return null;

      return {
        id: `${photo.id || `photo_${photoIndex + 1}`}_hf_${index + 1}`,
        photo_id: photo.id || `photo_${photoIndex + 1}`,
        source_photo: photo.name || `Photo ${photoIndex + 1}`,
        label,
        category,
        confidence: Number(clamp(confidence, 0, 0.99).toFixed(2)),
        visibility: confidence >= 0.45 ? "clear" : "partial",
        bounding_box: boundingBox,
        quantity: {
          value: 1,
          unit: unitFor(label),
          type: category === "produce" && !["apple", "orange", "lemon", "tomato", "pepper", "cucumber"].includes(label)
            ? "package_count"
            : "estimated_visible_count"
        },
        evidence: `${HF_DETECTION_MODEL} zero-shot object detection`,
        notes: "Detected by Hugging Face open-vocabulary object detection; review quantity before export.",
        source: ["hugging_face", "zero_shot_object_detection"],
        confirmed_by_user: false
      };
    })
    .filter(Boolean);

  return mergeDuplicateBoxes(detections).slice(0, 24);
}

function clamp01(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return clamp(number, 0, 1);
}

function normalizeGeminiBox(box) {
  let x = Number(box?.x);
  let y = Number(box?.y);
  let width = Number(box?.width);
  let height = Number(box?.height);

  if ([x, y, width, height].some(value => !Number.isFinite(value))) {
    return null;
  }

  const maxValue = Math.max(x, y, width, height);
  if (maxValue > 100) {
    x /= 1000;
    y /= 1000;
    width /= 1000;
    height /= 1000;
  } else if (maxValue > 1) {
    x /= 100;
    y /= 100;
    width /= 100;
    height /= 100;
  }

  return {
    x: Number(clamp01(x).toFixed(4)),
    y: Number(clamp01(y).toFixed(4)),
    width: Number(clamp(width, 0.02, 1).toFixed(4)),
    height: Number(clamp(height, 0.02, 1).toFixed(4))
  };
}

function parseGeminiText(response) {
  const text = response?.candidates?.[0]?.content?.parts
    ?.map(part => part.text || "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned no text.");
  }

  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Gemini response was not valid JSON.");
    return JSON.parse(match[0]);
  }
}

function normalizeGeminiDetections(raw, photo, photoIndex) {
  const items = Array.isArray(raw?.items) ? raw.items : [];
  const detections = items
    .map((item, index) => {
      const box = normalizeGeminiBox(item.bounding_box);
      if (!box) return null;
      if (box.width * box.height < 0.0018) return null;

      const label = normalizeModelLabel(item.name || "unknown item");
      const category = geminiCategories.includes(item.category) ? item.category : categoryFor(label);
      const confidencePenalty = isVagueLabel(label) ? 0.16 : 0;
      const confidence = clamp(Number(item.confidence) - confidencePenalty, 0.2, 0.98);
      const visibility = geminiVisibility.includes(item.visibility) ? item.visibility : (confidence >= 0.7 ? "clear" : "partial");
      const quantity = item.quantity || {};
      const quantityType = geminiQuantityTypes.includes(quantity.type) ? quantity.type : "estimated_visible_count";
      const quantityValue = Number.isFinite(Number(quantity.value)) ? Number(quantity.value) : null;

      if (isVagueLabel(label) && confidence < 0.62) return null;

      return {
        id: `${photo.id || `photo_${photoIndex + 1}`}_gemini_${index + 1}`,
        photo_id: photo.id || `photo_${photoIndex + 1}`,
        source_photo: photo.name || `Photo ${photoIndex + 1}`,
        label,
        category,
        confidence: Number(confidence.toFixed(2)),
        visibility,
        bounding_box: box,
        quantity: {
          value: quantityValue,
          unit: String(quantity.unit || unitFor(label)).trim() || "item",
          type: quantityType
        },
        evidence: String(item.evidence || `${GEMINI_MODEL} visual analysis`).trim(),
        notes: String(item.notes || "Detected by Gemini; review before export.").trim(),
        source: ["gemini", "vision_llm"],
        confirmed_by_user: false
      };
    })
    .filter(Boolean);

  return mergeDuplicateBoxes(detections).slice(0, 32);
}

function buildGeminiPrompt(photo) {
  const angle = photo.angle ? `This photo angle is: ${photo.angle}.` : "";
  return [
    "Analyze this refrigerator photo for a food inventory app.",
    angle,
    "Scan the full image, including left shelves, right shelves, door shelves, transparent door bins, edge-cropped bottles, bottom drawers, and partially blocked shelf items.",
    "Identify visible food items, drinks, packaged products, jars, bottles, cartons, produce, leftovers, and containers.",
    "Be specific when visual evidence supports it: use names like milk jug, egg carton, apple, orange, carrot, romaine lettuce, spinach, salad greens bag, yogurt cup, ketchup bottle, ranch dressing bottle, pickle jar, mayonnaise jar, deli meat package, or leftovers container.",
    "Do not use vague names like possible produce, possible package, food item, object, or item. If an object is visible but the contents are not, use unknown container or plastic container.",
    "Return only visually supported detections. Do not guess hidden items. Do not identify contents of closed opaque containers.",
    "Use normalized bounding boxes relative to the full image: x, y, width, height from 0 to 1. Boxes should tightly cover the visible item or package, not the whole shelf.",
    "For grouped foods like berries, grapes, greens, eggs in a carton, or packaged food, count the visible package/container/group, not individual hidden units.",
    "Use category values exactly from the schema. Confidence should reflect visual certainty, with lower scores for partial or blocked items.",
    "Return JSON only."
  ].filter(Boolean).join(" ");
}

function buildGeminiPayload(photo, mime, base64Image, prompt, mode) {
  const payload = {
    contents: [{
      parts: [
        {
          inline_data: {
            mime_type: mime || "image/jpeg",
            data: base64Image
          }
        },
        { text: prompt }
      ]
    }]
  };

  if (mode === "responseFormat") {
    payload.generationConfig = {
      responseFormat: {
        text: {
          mimeType: "application/json",
          schema: geminiDetectionSchema
        }
      }
    };
  } else if (mode === "legacyResponseSchema") {
    payload.generationConfig = {
      response_mime_type: "application/json",
      response_schema: geminiDetectionSchema
    };
  }

  return payload;
}

async function postGeminiPayload(payload, signal) {
  const response = await fetch(GEMINI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY
    },
    body: JSON.stringify(payload),
    signal
  });

  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { error: text };
  }

  if (!response.ok) {
    const error = new Error(json?.error?.message || json?.error || `Gemini returned ${response.status}.`);
    error.status = response.status;
    throw error;
  }

  return parseGeminiText(json);
}

async function callGeminiDetector(photo) {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  if (!photo.image_data) {
    throw new Error("No image payload was provided for Gemini analysis.");
  }

  const { mime, bytes } = dataUrlToBuffer(photo.image_data);
  const base64Image = bytes.toString("base64");
  const prompt = buildGeminiPrompt(photo);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const payloadModes = ["responseFormat", "legacyResponseSchema", "jsonMimeOnly"];
  let lastError;

  try {
    for (const mode of payloadModes) {
      try {
        return await postGeminiPayload(
          buildGeminiPayload(photo, mime, base64Image, prompt, mode),
          controller.signal
        );
      } catch (error) {
        lastError = error;
        if (error.status && ![400, 422].includes(error.status)) {
          throw error;
        }
      }
    }

    throw lastError || new Error("Gemini request failed.");
  } finally {
    clearTimeout(timeout);
  }
}

async function postHuggingFaceJson(payload, signal) {
  const headers = {
    "Content-Type": "application/json",
    "Accept": "application/json"
  };
  if (HF_TOKEN) headers.Authorization = `Bearer ${HF_TOKEN}`;

  const response = await fetch(HF_API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal
  });

  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { error: text };
  }

  if (!response.ok) {
    const error = new Error(json?.error || `Hugging Face returned ${response.status}.`);
    error.status = response.status;
    throw error;
  }

  return json;
}

async function callHuggingFaceDetector(photo) {
  if (!HF_TOKEN && !process.env.HF_ALLOW_ANONYMOUS) {
    throw new Error("HF_TOKEN or HUGGINGFACE_TOKEN is not configured.");
  }

  if (!photo.image_data) {
    throw new Error("No image payload was provided for hosted model analysis.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), HF_TIMEOUT_MS);
  const { bytes } = dataUrlToBuffer(photo.image_data);
  const base64 = bytes.toString("base64");
  const dataUrl = photo.image_data;
  const candidatePrompt = foodCandidateLabels.join(". ");

  const payloads = [
    {
      inputs: dataUrl,
      parameters: {
        candidate_labels: foodCandidateLabels,
        threshold: 0.18
      },
      options: { wait_for_model: true }
    },
    {
      inputs: {
        image: dataUrl,
        candidate_labels: foodCandidateLabels
      },
      parameters: {
        threshold: 0.18
      },
      options: { wait_for_model: true }
    },
    {
      inputs: {
        image: base64,
        text: candidatePrompt
      },
      parameters: {
        candidate_labels: foodCandidateLabels,
        threshold: 0.18
      },
      options: { wait_for_model: true }
    }
  ];

  let lastError;
  try {
    for (const payload of payloads) {
      try {
        return await postHuggingFaceJson(payload, controller.signal);
      } catch (error) {
        lastError = error;
        if (error.status && ![400, 422].includes(error.status)) {
          throw error;
        }
      }
    }
  } finally {
    clearTimeout(timeout);
  }

  throw lastError || new Error("Hugging Face detection request failed.");
}

async function makeDetections(photos = []) {
  const allDetections = [];
  const modelErrors = [];

  for (const [photoIndex, photo] of photos.entries()) {
    if (photo.source === "demo") continue;

    try {
      const rawGemini = await callGeminiDetector(photo);
      allDetections.push(...normalizeGeminiDetections(rawGemini, photo, photoIndex));
    } catch (error) {
      modelErrors.push(`${photo.name || `Photo ${photoIndex + 1}`} Gemini: ${error.message}`);
    }

    try {
      const raw = await callHuggingFaceDetector(photo);
      allDetections.push(...normalizeHfDetections(raw, photo, photoIndex));
    } catch (error) {
      modelErrors.push(`${photo.name || `Photo ${photoIndex + 1}`} Hugging Face: ${error.message}`);
    }
  }

  return {
    detections: mergeDuplicateBoxes(allDetections).slice(0, 40),
    errors: modelErrors
  };
}

function buildReport(detections, scanMode) {
  const categories = {};
  let clearItems = 0;
  let uncertainItems = 0;
  let unknownItems = 0;

  detections.forEach(item => {
    categories[item.category] = (categories[item.category] || 0) + 1;
    if (item.visibility === "clear" && item.confidence >= 0.75) clearItems += 1;
    if (item.visibility !== "clear" || item.confidence < 0.75) uncertainItems += 1;
    if (item.category === "unknown" || item.label.includes("unknown")) unknownItems += 1;
  });

  return {
    report_id: `scan_${Date.now()}`,
    scan_mode: scanMode || "quick_scan",
    total_unique_items: detections.length,
    clear_items: clearItems,
    uncertain_items: uncertainItems,
    unknown_items: unknownItems,
    categories,
    items: detections,
    uncertainty_notes: [
      "This local demo uses deterministic candidate detections for review.",
      "Closed containers are labeled as containers unless contents are visible."
    ]
  };
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders
  });
  res.end(JSON.stringify(payload, null, 2));
}

function handleStatic(req, res) {
  const requestPath = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);
  const filePath = path.normalize(path.join(root, requestPath === "/" ? "index.html" : requestPath));

  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "POST" && url.pathname === "/api/analyze-fridge") {
    try {
      const body = await readJson(req);
      const result = await makeDetections(body.photos || []);
      const detections = result.detections;
      const usedGemini = detections.some(item => item.source?.includes("gemini"));
      const usedHf = detections.some(item => item.source?.includes("hugging_face"));
      const provider = [
        usedGemini ? "Gemini" : "",
        usedHf ? "Hugging Face" : ""
      ].filter(Boolean).join(" + ") || "Model unavailable";
      const message = detections.length
        ? `Analyzed with ${provider}${usedGemini ? ` (${GEMINI_MODEL})` : ""}${usedHf ? ` and ${HF_DETECTION_MODEL}` : ""}.`
        : (result.errors[0] || "No Gemini or Hugging Face detections returned.");
      sendJson(res, 200, {
        detections,
        report: buildReport(detections, body.scan_mode),
        provider,
        model: usedGemini && usedHf ? `${GEMINI_MODEL}, ${HF_DETECTION_MODEL}` : usedGemini ? GEMINI_MODEL : HF_DETECTION_MODEL,
        message,
        errors: result.errors
      });
    } catch (error) {
      sendJson(res, 400, { error: error.message });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/verify-detections") {
    try {
      const body = await readJson(req);
      const detections = Array.isArray(body.detections) ? body.detections : [];
      const verified = detections.map(item => {
        if (item.category === "container" && !item.label.includes("unknown")) {
          return {
            ...item,
            label: `unknown ${item.label}`,
            confidence: Math.min(item.confidence || 0.5, 0.62),
            visibility: item.visibility === "clear" ? "partial" : item.visibility,
            notes: `${item.notes || ""} Contents were generalized by verifier.`.trim()
          };
        }
        return item;
      });
      sendJson(res, 200, { detections: verified });
    } catch (error) {
      sendJson(res, 400, { error: error.message });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/export-report") {
    try {
      const body = await readJson(req);
      sendJson(res, 200, body.report || body, {
        "Content-Disposition": "attachment; filename=\"fridgevision-report.json\""
      });
    } catch (error) {
      sendJson(res, 400, { error: error.message });
    }
    return;
  }

  if (req.method === "GET") {
    handleStatic(req, res);
    return;
  }

  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Method not allowed");
});

server.listen(port, "127.0.0.1", () => {
  console.log(`FridgeVision is running at http://127.0.0.1:${port}`);
});
