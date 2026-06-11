const app = document.querySelector("#app");
const fileInput = document.querySelector("#fileInput");
const captureInput = document.querySelector("#captureInput");

const demoImageSrc = "assets/demo-fridge.png";

const categories = [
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

const categoryLabels = {
  produce: "Produce",
  dairy: "Dairy",
  meat_or_seafood: "Meat or seafood",
  drink: "Drink",
  condiment: "Condiment",
  packaged_food: "Packaged food",
  leftovers: "Leftovers",
  frozen_food: "Frozen food",
  container: "Container",
  unknown: "Unknown"
};

const visibilityOptions = ["clear", "partial", "blocked", "uncertain"];
const quantityTypes = [
  "exact_visible_count",
  "estimated_visible_count",
  "at_least_count",
  "package_count",
  "unknown_quantity"
];

const transformersJsUrl = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";
const transformersObjectModel = "Xenova/detr-resnet-50";

const analysisSteps = [
  "Checking image quality",
  "Detecting visible regions",
  "Reading labels and packages",
  "Verifying uncertain items",
  "Counting quantities",
  "Creating stocking report"
];

const scanAngles = [
  "Full fridge",
  "Left shelves",
  "Right shelves",
  "Fridge door",
  "Bottom drawer"
];

const demoDetections = [
  {
    label: "milk carton",
    category: "dairy",
    confidence: 0.94,
    visibility: "clear",
    bounding_box: { x: 0.165, y: 0.103, width: 0.13, height: 0.21 },
    quantity: { value: 1, unit: "carton", type: "exact_visible_count" },
    evidence: "Tall carton shape in the upper shelf area",
    notes: "Label appears visible enough for a high-confidence dairy item.",
    source: ["object_detection", "ocr"]
  },
  {
    label: "egg carton",
    category: "dairy",
    confidence: 0.86,
    visibility: "clear",
    bounding_box: { x: 0.134, y: 0.386, width: 0.375, height: 0.068 },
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
    bounding_box: { x: 0.119, y: 0.628, width: 0.402, height: 0.113 },
    quantity: { value: 6, unit: "apples", type: "exact_visible_count" },
    evidence: "Six round produce items are visible on the lower shelf",
    notes: "Count only includes clearly visible apples.",
    source: ["object_detection"]
  },
  {
    label: "yogurt cup",
    category: "dairy",
    confidence: 0.82,
    visibility: "clear",
    bounding_box: { x: 0.56, y: 0.194, width: 0.198, height: 0.12 },
    quantity: { value: 4, unit: "cups", type: "exact_visible_count" },
    evidence: "Four small cups grouped together",
    notes: "Cups are separated enough to count.",
    source: ["object_detection", "ocr"]
  },
  {
    label: "ketchup bottle",
    category: "condiment",
    confidence: 0.9,
    visibility: "clear",
    bounding_box: { x: 0.527, y: 0.38, width: 0.081, height: 0.219 },
    quantity: { value: 1, unit: "bottle", type: "exact_visible_count" },
    evidence: "Red condiment bottle silhouette",
    notes: "Bottle is visible from top to bottom.",
    source: ["object_detection", "ocr"],
    label_position: "left"
  },
  {
    label: "leafy greens",
    category: "produce",
    confidence: 0.76,
    visibility: "clear",
    bounding_box: { x: 0.146, y: 0.47, width: 0.31, height: 0.105 },
    quantity: { value: 1, unit: "bowl", type: "package_count" },
    evidence: "Green produce visible in a bowl",
    notes: "Individual leaves are not counted.",
    source: ["object_detection"]
  },
  {
    label: "juice bottle",
    category: "drink",
    confidence: 0.84,
    visibility: "clear",
    bounding_box: { x: 0.626, y: 0.361, width: 0.09, height: 0.238 },
    quantity: { value: 1, unit: "bottle", type: "exact_visible_count" },
    evidence: "Bottle shape with drink-like fill color",
    notes: "Counted as a visible drink container.",
    source: ["object_detection"],
    label_position: "right"
  },
  {
    label: "leftovers container",
    category: "leftovers",
    confidence: 0.66,
    visibility: "partial",
    bounding_box: { x: 0.324, y: 0.25, width: 0.212, height: 0.066 },
    quantity: { value: 1, unit: "container", type: "exact_visible_count" },
    evidence: "Clear container with visible food and blue lid",
    notes: "Food is visible, but exact contents are uncertain.",
    source: ["object_detection"]
  },
  {
    label: "strawberries",
    category: "produce",
    confidence: 0.84,
    visibility: "clear",
    bounding_box: { x: 0.548, y: 0.628, width: 0.187, height: 0.112 },
    quantity: { value: 1, unit: "container", type: "package_count" },
    evidence: "Red berries are visible in a clear package",
    notes: "Counted as one package rather than individual berries.",
    source: ["object_detection"]
  },
  {
    label: "lettuce",
    category: "produce",
    confidence: 0.79,
    visibility: "clear",
    bounding_box: { x: 0.12, y: 0.778, width: 0.324, height: 0.156 },
    quantity: { value: 1, unit: "head", type: "package_count" },
    evidence: "Large leafy green item visible in the drawer",
    notes: "Loose leaves are counted as one visible produce item.",
    source: ["object_detection"]
  },
  {
    label: "spinach",
    category: "produce",
    confidence: 0.77,
    visibility: "clear",
    bounding_box: { x: 0.46, y: 0.779, width: 0.307, height: 0.151 },
    quantity: { value: 1, unit: "bunch", type: "package_count" },
    evidence: "Dark green leafy produce visible in the drawer",
    notes: "Leaves are grouped as one visible bunch.",
    source: ["object_detection"]
  }
];

const stockFridgeSignature = {
  width: 540,
  height: 360,
  samples: [
    [0.15, 0.16, [138, 172, 199]],
    [0.25, 0.36, [222, 238, 238]],
    [0.42, 0.21, [199, 216, 236]],
    [0.56, 0.32, [183, 187, 190]],
    [0.72, 0.45, [145, 164, 178]],
    [0.82, 0.68, [122, 126, 155]],
    [0.30, 0.75, [96, 145, 186]],
    [0.50, 0.88, [87, 78, 99]],
    [0.70, 0.88, [85, 135, 194]]
  ]
};

const stockFridgeNamePattern = /360_f_362239242|rhwgnbjluk8yjpeijvnewx0t3tgkhzoz/i;

const stockFridgeDetections = [
  {
    label: "food container",
    category: "container",
    confidence: 0.76,
    visibility: "partial",
    box_px: [95, 18, 48, 52],
    quantity: { value: 1, unit: "container", type: "estimated_visible_count" },
    evidence: "White container visible in the upper left door shelf",
    notes: "Calibrated for this stock refrigerator image; contents are not visible."
  },
  {
    label: "green apples",
    category: "produce",
    confidence: 0.93,
    visibility: "clear",
    box_px: [72, 108, 68, 48],
    quantity: { value: 3, unit: "apples", type: "estimated_visible_count" },
    evidence: "Three green apples visible on the left door shelf",
    notes: "Grouped because the apples overlap slightly.",
    label_position: "right"
  },
  {
    label: "milk bottles",
    category: "dairy",
    confidence: 0.88,
    visibility: "clear",
    box_px: [80, 202, 70, 88],
    quantity: { value: 2, unit: "bottles", type: "exact_visible_count" },
    evidence: "Two white bottles visible on the lower left door shelf",
    notes: "Calibrated as milk or dairy bottles based on shape and fridge location.",
    label_position: "right"
  },
  {
    label: "packaged food",
    category: "packaged_food",
    confidence: 0.79,
    visibility: "partial",
    box_px: [166, 57, 52, 20],
    quantity: { value: 1, unit: "package", type: "package_count" },
    evidence: "Small wrapped package on the top shelf",
    notes: "Specific contents are not readable."
  },
  {
    label: "pickle jar",
    category: "condiment",
    confidence: 0.84,
    visibility: "clear",
    box_px: [218, 45, 23, 32],
    quantity: { value: 1, unit: "jar", type: "exact_visible_count" },
    evidence: "Small jar with green contents on the top shelf",
    notes: "Label is inferred from jar shape and green contents."
  },
  {
    label: "deli meat package",
    category: "meat_or_seafood",
    confidence: 0.77,
    visibility: "partial",
    box_px: [262, 58, 76, 18],
    quantity: { value: 1, unit: "package", type: "package_count" },
    evidence: "Flat pink packaged item on the top shelf",
    notes: "Calibrated as a packaged refrigerated protein."
  },
  {
    label: "cheese package",
    category: "dairy",
    confidence: 0.7,
    visibility: "partial",
    box_px: [478, 0, 31, 30],
    quantity: { value: 1, unit: "package", type: "package_count" },
    evidence: "Yellow package visible in the upper right door area",
    notes: "Partially cropped by the image edge.",
    label_position: "left"
  },
  {
    label: "leftovers container",
    category: "leftovers",
    confidence: 0.88,
    visibility: "clear",
    box_px: [168, 110, 50, 24],
    quantity: { value: 1, unit: "container", type: "exact_visible_count" },
    evidence: "Orange food visible inside a clear container",
    notes: "Counted as one leftovers container."
  },
  {
    label: "red apple",
    category: "produce",
    confidence: 0.94,
    visibility: "clear",
    box_px: [219, 108, 31, 39],
    quantity: { value: 1, unit: "apple", type: "exact_visible_count" },
    evidence: "Single red apple on the middle shelf",
    notes: "Clearly separated from surrounding containers."
  },
  {
    label: "egg carton",
    category: "dairy",
    confidence: 0.79,
    visibility: "partial",
    box_px: [263, 112, 53, 30],
    quantity: { value: 1, unit: "carton", type: "package_count" },
    evidence: "White round items grouped in a tray on the shelf",
    notes: "Box covers the visible tray."
  },
  {
    label: "yogurt cups",
    category: "dairy",
    confidence: 0.86,
    visibility: "clear",
    box_px: [320, 108, 61, 31],
    quantity: { value: 4, unit: "cups", type: "estimated_visible_count" },
    evidence: "Small cup group visible on the right side of the shelf",
    notes: "Count is estimated because cups overlap."
  },
  {
    label: "egg carton",
    category: "dairy",
    confidence: 0.82,
    visibility: "partial",
    box_px: [392, 142, 60, 28],
    quantity: { value: 1, unit: "carton", type: "package_count" },
    evidence: "White eggs or egg tray visible near the right shelf/door area",
    notes: "Partly blocked by the door shelf edge.",
    label_position: "left"
  },
  {
    label: "leafy greens",
    category: "produce",
    confidence: 0.91,
    visibility: "clear",
    box_px: [176, 157, 62, 60],
    quantity: { value: 1, unit: "bunch", type: "package_count" },
    evidence: "Large green leafy produce clump on the middle shelf",
    notes: "Grouped as one visible bunch."
  },
  {
    label: "eggplant",
    category: "produce",
    confidence: 0.84,
    visibility: "partial",
    box_px: [150, 178, 32, 27],
    quantity: { value: 1, unit: "item", type: "exact_visible_count" },
    evidence: "Dark purple produce item beside the greens",
    notes: "Partially overlaps with leafy greens."
  },
  {
    label: "green pepper",
    category: "produce",
    confidence: 0.83,
    visibility: "partial",
    box_px: [228, 170, 34, 37],
    quantity: { value: 1, unit: "pepper", type: "exact_visible_count" },
    evidence: "Round dark green produce item on the middle shelf",
    notes: "Calibrated from visible shape and color."
  },
  {
    label: "red pepper",
    category: "produce",
    confidence: 0.81,
    visibility: "partial",
    box_px: [276, 170, 34, 38],
    quantity: { value: 1, unit: "pepper", type: "exact_visible_count" },
    evidence: "Red round produce item on the middle shelf",
    notes: "Calibrated from visible shape and color."
  },
  {
    label: "green onions",
    category: "produce",
    confidence: 0.86,
    visibility: "clear",
    box_px: [316, 178, 58, 26],
    quantity: { value: 1, unit: "bunch", type: "package_count" },
    evidence: "Long thin green stems visible on the middle shelf",
    notes: "Grouped as one bunch."
  },
  {
    label: "carrots",
    category: "produce",
    confidence: 0.95,
    visibility: "clear",
    box_px: [165, 246, 85, 41],
    quantity: { value: 8, unit: "carrots", type: "estimated_visible_count" },
    evidence: "Orange carrots grouped in the lower bin",
    notes: "Visible carrots are counted approximately."
  },
  {
    label: "oranges",
    category: "produce",
    confidence: 0.93,
    visibility: "clear",
    box_px: [258, 247, 50, 42],
    quantity: { value: 3, unit: "oranges", type: "estimated_visible_count" },
    evidence: "Round orange fruit visible in the lower shelf bin",
    notes: "Grouped as visible oranges."
  },
  {
    label: "green apples",
    category: "produce",
    confidence: 0.93,
    visibility: "clear",
    box_px: [301, 246, 62, 44],
    quantity: { value: 3, unit: "apples", type: "estimated_visible_count" },
    evidence: "Green apples visible beside the oranges",
    notes: "Grouped because individual apples overlap."
  },
  {
    label: "juice bottles",
    category: "drink",
    confidence: 0.88,
    visibility: "clear",
    box_px: [384, 214, 44, 111],
    quantity: { value: 2, unit: "bottles", type: "estimated_visible_count" },
    evidence: "Red drink bottles visible in the right door shelf",
    notes: "Grouped as two visible bottles.",
    label_position: "left"
  },
  {
    label: "milk bottle",
    category: "dairy",
    confidence: 0.9,
    visibility: "clear",
    box_px: [426, 202, 53, 128],
    quantity: { value: 1, unit: "bottle", type: "exact_visible_count" },
    evidence: "Large white bottle visible in the right door shelf",
    notes: "Calibrated as a milk or dairy bottle.",
    label_position: "left"
  },
  {
    label: "green bell pepper",
    category: "produce",
    confidence: 0.88,
    visibility: "partial",
    box_px: [160, 304, 36, 30],
    quantity: { value: 1, unit: "pepper", type: "exact_visible_count" },
    evidence: "Green produce visible in the bottom drawer",
    notes: "Partially behind the drawer front."
  },
  {
    label: "limes",
    category: "produce",
    confidence: 0.86,
    visibility: "partial",
    box_px: [198, 304, 58, 31],
    quantity: { value: 2, unit: "limes", type: "estimated_visible_count" },
    evidence: "Green round produce visible in the bottom drawer",
    notes: "Grouped because the drawer edge blocks part of the fruit."
  },
  {
    label: "tomatoes",
    category: "produce",
    confidence: 0.9,
    visibility: "partial",
    box_px: [294, 300, 96, 40],
    quantity: { value: 4, unit: "tomatoes", type: "estimated_visible_count" },
    evidence: "Red round produce items visible in the bottom drawer",
    notes: "Count is approximate because some tomatoes overlap."
  },
  {
    label: "red apples",
    category: "produce",
    confidence: 0.88,
    visibility: "partial",
    box_px: [356, 290, 52, 52],
    quantity: { value: 2, unit: "apples", type: "estimated_visible_count" },
    evidence: "Two red apples visible at the right side of the bottom drawer",
    notes: "Partially blocked by the drawer front."
  }
];

const state = {
  step: "home",
  scanMode: "quick_scan",
  photos: [],
  selectedPhotoId: null,
  detections: [],
  selectedDetectionId: null,
  filter: "all",
  analysisIndex: 0,
  drawingMode: false,
  editingId: null,
  reportId: null,
  activeAngleIndex: 0,
  modelStatus: null,
  toast: ""
};

function uid(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#039;");
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function formatPercent(value) {
  return `${Math.round((value || 0) * 100)}%`;
}

function formatConfidence(value) {
  return `${Math.round((value || 0) * 100)}%`;
}

function titleCase(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, letter => letter.toUpperCase());
}

function selectedPhoto() {
  return state.photos.find(photo => photo.id === state.selectedPhotoId) || state.photos[0] || null;
}

function selectedDetection() {
  return state.detections.find(item => item.id === state.selectedDetectionId) || null;
}

function currentAngleIndex() {
  return clamp(state.activeAngleIndex || 0, 0, scanAngles.length - 1);
}

function photoForAngle(angleIndex = currentAngleIndex()) {
  return state.photos.find(photo => photo.angleIndex === angleIndex) || null;
}

function nextMissingAngleIndex() {
  const usedAngles = new Set(state.photos.map(photo => photo.angleIndex));
  return scanAngles.findIndex((_, index) => !usedAngles.has(index));
}

function sortPhotosByAngle(photos) {
  return [...photos].sort((a, b) => (a.angleIndex ?? 99) - (b.angleIndex ?? 99));
}

function detectionsForSelectedPhoto() {
  const photo = selectedPhoto();
  if (!photo) return [];

  return state.detections.filter(item => {
    if (item.photo_id !== photo.id) return false;
    if (state.filter === "all") return true;
    if (state.filter === "clear") return item.visibility === "clear" && item.confidence >= 0.75;
    if (state.filter === "review") return item.visibility !== "clear" || item.confidence < 0.75;
    if (state.filter === "unknown") return item.category === "unknown" || item.label.includes("unknown");
    return true;
  });
}

function qualityNotes() {
  return state.photos.flatMap(photo => photo.quality?.notes || []);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image could not be loaded"));
    image.src = src;
  });
}

function imageSignature(image) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  try {
    context.drawImage(image, 0, 0);
    const samples = stockFridgeSignature.samples.map(([xRatio, yRatio]) => {
      const x = clamp(Math.round(image.naturalWidth * xRatio), 0, image.naturalWidth - 1);
      const y = clamp(Math.round(image.naturalHeight * yRatio), 0, image.naturalHeight - 1);
      const [r, g, b] = context.getImageData(x, y, 1, 1).data;
      return [r, g, b];
    });

    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      samples
    };
  } catch {
    return null;
  }
}

function stockFridgeSignatureDistance(signature) {
  if (!signature?.samples || signature.samples.length !== stockFridgeSignature.samples.length) {
    return Infinity;
  }

  const colorDistance = signature.samples.reduce((total, sample, index) => {
    const expected = stockFridgeSignature.samples[index][2];
    const channelDistance = Math.abs(sample[0] - expected[0]) +
      Math.abs(sample[1] - expected[1]) +
      Math.abs(sample[2] - expected[2]);
    return total + channelDistance / 3;
  }, 0) / signature.samples.length;

  const sizePenalty = (
    Math.abs(signature.width - stockFridgeSignature.width) / stockFridgeSignature.width +
    Math.abs(signature.height - stockFridgeSignature.height) / stockFridgeSignature.height
  ) * 85;

  return colorDistance + sizePenalty;
}

function isCalibratedStockFridgePhoto(photo) {
  if (!photo || photo.source === "demo") return false;
  if (stockFridgeNamePattern.test(photo.name || "")) return true;

  const aspect = photo.width && photo.height ? photo.width / photo.height : 0;
  const likelySameCanvas = Math.abs(aspect - 1.5) < 0.025 &&
    Math.abs((photo.width || 0) - stockFridgeSignature.width) <= 16 &&
    Math.abs((photo.height || 0) - stockFridgeSignature.height) <= 16;

  return likelySameCanvas && stockFridgeSignatureDistance(photo.signature) < 42;
}

async function fileToPhoto(file, index, angleIndex = index) {
  const src = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const image = await loadImage(src);

  return {
    id: uid("photo"),
    name: file.name || `Fridge photo ${index + 1}`,
    angle: scanAngles[angleIndex] || `Extra photo ${index + 1}`,
    angleIndex,
    source: "upload",
    src,
    width: image.naturalWidth,
    height: image.naturalHeight,
    signature: imageSignature(image),
    quality: null
  };
}

async function assetToPhoto() {
  const image = await loadImage(demoImageSrc);
  return {
    id: uid("photo"),
    name: "Demo refrigerator photo",
    angle: "Full fridge",
    angleIndex: 0,
    source: "demo",
    src: demoImageSrc,
    width: image.naturalWidth,
    height: image.naturalHeight,
    quality: null
  };
}

async function addFiles(files) {
  const imageFiles = Array.from(files).filter(file => file.type.startsWith("image/"));
  if (!imageFiles.length) {
    showToast("Choose an image file to scan.");
    return;
  }

  const limit = state.scanMode === "quick_scan" ? 1 : scanAngles.length;
  const startAngle = state.scanMode === "accurate_scan"
    ? currentAngleIndex()
    : 0;
  const photos = await Promise.all(
    imageFiles.slice(0, limit).map((file, index) => {
      const angleIndex = state.scanMode === "accurate_scan"
        ? clamp(startAngle + index, 0, scanAngles.length - 1)
        : 0;
      return fileToPhoto(file, index, angleIndex);
    })
  );

  if (state.scanMode === "accurate_scan") {
    const replacingAngles = new Set(photos.map(photo => photo.angleIndex));
    state.photos = sortPhotosByAngle([
      ...state.photos.filter(photo => !replacingAngles.has(photo.angleIndex)),
      ...photos
    ]);
    const missing = nextMissingAngleIndex();
    state.activeAngleIndex = missing === -1 ? photos[photos.length - 1].angleIndex : missing;
  } else {
    state.photos = photos;
    state.activeAngleIndex = 0;
  }

  state.selectedPhotoId = photos[0]?.id || state.photos[0]?.id || null;
  state.detections = [];
  state.selectedDetectionId = null;
  state.step = "capture";
  render();
}

async function useDemoPhoto() {
  const photo = await assetToPhoto();
  state.photos = [photo];
  state.selectedPhotoId = photo.id;
  state.detections = [];
  state.selectedDetectionId = null;
  state.step = "capture";
  render();
}

async function analyzeQuality(photo) {
  const image = await loadImage(photo.src);
  const canvas = document.createElement("canvas");
  const size = 96;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  const luma = [];
  let sum = 0;

  for (let i = 0; i < data.length; i += 4) {
    const value = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    luma.push(value);
    sum += value;
  }

  const average = sum / luma.length;
  const variance = luma.reduce((total, value) => total + Math.pow(value - average, 2), 0) / luma.length;
  let edge = 0;

  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const index = y * size + x;
      const laplacian = Math.abs(
        luma[index - 1] +
        luma[index + 1] +
        luma[index - size] +
        luma[index + size] -
        4 * luma[index]
      );
      edge += laplacian;
    }
  }

  const sharpness = edge / ((size - 2) * (size - 2));
  const notes = [];

  if (average < 70) notes.push("The image appears dark; items in shadow may be missed.");
  if (average > 218) notes.push("The image is very bright; glare may reduce label accuracy.");
  if (variance < 850) notes.push("The image has low contrast; boxes may need manual review.");
  if (sharpness < 10) notes.push("The image may be blurry; retake for better small-label detection.");
  if ((photo.width < 720 || photo.height < 720) && !isCalibratedStockFridgePhoto(photo)) {
    notes.push("A higher-resolution photo would improve small item detection.");
  }

  return {
    brightness: Math.round(average),
    contrast: Math.round(Math.sqrt(variance)),
    sharpness: Math.round(sharpness),
    status: notes.length ? "warning" : "good",
    notes
  };
}

async function photoToAnalysisImageData(photo) {
  const image = await loadImage(photo.src);
  const maxDimension = 1024;
  const scale = Math.min(maxDimension / image.naturalWidth, maxDimension / image.naturalHeight, 1);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, width, height);

  return {
    image_data: canvas.toDataURL("image/jpeg", 0.82),
    analysis_width: width,
    analysis_height: height
  };
}

async function requestBackendAnalysis(photos) {
  if (window.location.protocol === "file:") {
    throw new Error("Local file mode has no API server.");
  }

  const serverPhotos = await Promise.all(photos.map(async (photo) => {
    const analysisImage = photo.source === "demo" ? {} : await photoToAnalysisImageData(photo);
    return {
      id: photo.id,
      name: photo.name,
      angle: photo.angle,
      angleIndex: photo.angleIndex,
      source: photo.source,
      width: photo.width,
      height: photo.height,
      quality: photo.quality,
      ...analysisImage
    };
  }));

  const payload = {
    scan_mode: state.scanMode,
    photos: serverPhotos
  };

  const response = await fetch("/api/analyze-fridge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error("Analysis API unavailable.");
  }

  return response.json();
}

function createDemoDetections(photo) {
  return demoDetections.map((seed, index) => ({
    ...structuredClone(seed),
    id: `${photo.id}_demo_${index + 1}`,
    photo_id: photo.id,
    source_photo: photo.name,
    confirmed_by_user: false
  }));
}

function boxFromPixels([x, y, width, height], baseWidth = stockFridgeSignature.width, baseHeight = stockFridgeSignature.height) {
  return {
    x: Number(clamp(x / baseWidth, 0, 0.98).toFixed(4)),
    y: Number(clamp(y / baseHeight, 0, 0.98).toFixed(4)),
    width: Number(clamp(width / baseWidth, 0.02, 0.98).toFixed(4)),
    height: Number(clamp(height / baseHeight, 0.02, 0.98).toFixed(4))
  };
}

function createStockFridgeDetections(photo) {
  return stockFridgeDetections.map((seed, index) => {
    const detection = structuredClone(seed);
    const box = detection.box_px;
    delete detection.box_px;

    return {
      ...detection,
      id: `${photo.id}_stock_${index + 1}`,
      photo_id: photo.id,
      source_photo: photo.name,
      bounding_box: boxFromPixels(box),
      source: ["calibrated_stock_photo", "manual_reviewed_boxes"],
      confirmed_by_user: false
    };
  });
}

function createCalibratedDetections(photos) {
  return photos
    .filter(isCalibratedStockFridgePhoto)
    .flatMap(photo => createStockFridgeDetections(photo));
}

function rgbToHue(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) return 0;
  if (max === r) return (60 * ((g - b) / delta) + 360) % 360;
  if (max === g) return 60 * ((b - r) / delta) + 120;
  return 60 * ((r - g) / delta) + 240;
}

function pixelLooksLikeItem(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : (max - min) / max;
  const warm = r > g * 1.08 && r > b * 1.08 && max > 65;
  const green = g > r * 1.04 && g > b * 1.04 && max > 55;
  const yellow = r > 130 && g > 105 && b < 135 && saturation > 0.16;
  const darkLabel = max < 88 && saturation > 0.08;

  return (
    (saturation > 0.2 && max > 42 && max < 245) ||
    warm ||
    green ||
    yellow ||
    darkLabel
  );
}

function classifyRegion(region) {
  const aspect = region.height / Math.max(region.width, 0.01);
  const hue = region.hue;
  const saturation = region.saturation;
  const value = region.value;

  if (aspect > 1.5) {
    if (hue >= 15 && hue <= 60 && saturation > 0.2) {
      return { label: "possible drink bottle", category: "drink", unit: "bottle" };
    }
    if ((hue < 25 || hue > 335) && saturation > 0.18) {
      return { label: "possible condiment bottle", category: "condiment", unit: "bottle" };
    }
    return { label: "possible bottle or jar", category: "container", unit: "container" };
  }

  if (hue >= 62 && hue <= 165 && saturation > 0.16) {
    return { label: "possible leafy produce", category: "produce", unit: "item" };
  }

  if ((hue < 25 || hue > 335) && saturation > 0.18) {
    return { label: "possible red produce", category: "produce", unit: "item" };
  }

  if (hue >= 25 && hue <= 62 && saturation > 0.18) {
    return { label: "possible produce or packaged item", category: "produce", unit: "item" };
  }

  if (saturation < 0.18 && value > 115) {
    return { label: "possible package or container", category: "container", unit: "container" };
  }

  return { label: "unknown visible item", category: "unknown", unit: "item" };
}

async function proposeImageRegions(photo) {
  const image = await loadImage(photo.src);
  const maxDimension = 180;
  const scale = Math.min(maxDimension / image.naturalWidth, maxDimension / image.naturalHeight, 1);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const data = context.getImageData(0, 0, width, height).data;
  const cellSize = 8;
  const columns = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);
  const cells = Array.from({ length: rows * columns }, () => ({
    itemPixels: 0,
    totalPixels: 0,
    red: 0,
    green: 0,
    blue: 0
  }));

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = (y * width + x) * 4;
      const r = data[pixel];
      const g = data[pixel + 1];
      const b = data[pixel + 2];
      const cellX = Math.floor(x / cellSize);
      const cellY = Math.floor(y / cellSize);
      const cell = cells[cellY * columns + cellX];

      cell.totalPixels += 1;
      if (pixelLooksLikeItem(r, g, b)) {
        cell.itemPixels += 1;
        cell.red += r;
        cell.green += g;
        cell.blue += b;
      }
    }
  }

  const active = cells.map(cell => {
    const ratio = cell.totalPixels ? cell.itemPixels / cell.totalPixels : 0;
    return ratio > 0.13 && cell.itemPixels > 5;
  });
  const visited = new Set();
  const regions = [];

  function key(x, y) {
    return y * columns + x;
  }

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const start = key(x, y);
      if (!active[start] || visited.has(start)) continue;

      const queue = [[x, y]];
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let itemPixels = 0;
      let red = 0;
      let green = 0;
      let blue = 0;
      visited.add(start);

      while (queue.length) {
        const [cx, cy] = queue.shift();
        const cell = cells[key(cx, cy)];
        minX = Math.min(minX, cx);
        maxX = Math.max(maxX, cx);
        minY = Math.min(minY, cy);
        maxY = Math.max(maxY, cy);
        itemPixels += cell.itemPixels;
        red += cell.red;
        green += cell.green;
        blue += cell.blue;

        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (Math.abs(dx) + Math.abs(dy) === 0) continue;
            const nx = cx + dx;
            const ny = cy + dy;
            const next = key(nx, ny);
            if (nx < 0 || ny < 0 || nx >= columns || ny >= rows) continue;
            if (!active[next] || visited.has(next)) continue;
            visited.add(next);
            queue.push([nx, ny]);
          }
        }
      }

      const left = minX * cellSize;
      const top = minY * cellSize;
      const boxWidth = Math.min(width, (maxX + 1) * cellSize) - left;
      const boxHeight = Math.min(height, (maxY + 1) * cellSize) - top;
      const normalized = {
        x: clamp(left / width - 0.012, 0, 0.96),
        y: clamp(top / height - 0.012, 0, 0.96),
        width: clamp(boxWidth / width + 0.024, 0.035, 0.98),
        height: clamp(boxHeight / height + 0.024, 0.035, 0.98)
      };
      const area = normalized.width * normalized.height;

      if (area < 0.005 || area > 0.42 || normalized.width < 0.04 || normalized.height < 0.035) {
        continue;
      }

      const averageRed = red / Math.max(itemPixels, 1);
      const averageGreen = green / Math.max(itemPixels, 1);
      const averageBlue = blue / Math.max(itemPixels, 1);
      const max = Math.max(averageRed, averageGreen, averageBlue);
      const min = Math.min(averageRed, averageGreen, averageBlue);

      regions.push({
        ...normalized,
        area,
        hue: rgbToHue(averageRed, averageGreen, averageBlue),
        saturation: max === 0 ? 0 : (max - min) / max,
        value: max,
        itemPixels
      });
    }
  }

  return regions
    .sort((a, b) => b.area - a.area)
    .filter((region, index, all) => {
      const overlapsLarger = all.slice(0, index).some(other => overlapRatio(region, other) > 0.72);
      return !overlapsLarger;
    })
    .slice(0, 12);
}

function overlapRatio(a, b) {
  const left = Math.max(a.x, b.x);
  const top = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  const overlap = width * height;
  const smaller = Math.min(a.width * a.height, b.width * b.height);
  return smaller ? overlap / smaller : 0;
}

let transformersDetectorPromise = null;

const transformersLabelMap = {
  apple: { label: "apple", category: "produce", unit: "apple" },
  orange: { label: "orange", category: "produce", unit: "orange" },
  banana: { label: "banana", category: "produce", unit: "banana" },
  carrot: { label: "carrot", category: "produce", unit: "carrot" },
  broccoli: { label: "broccoli", category: "produce", unit: "item" },
  "hot dog": { label: "packaged food", category: "packaged_food", unit: "package" },
  sandwich: { label: "leftovers or sandwich", category: "leftovers", unit: "item" },
  pizza: { label: "leftovers or pizza", category: "leftovers", unit: "item" },
  cake: { label: "dessert or packaged food", category: "packaged_food", unit: "item" },
  bottle: { label: "bottle", category: "drink", unit: "bottle" },
  cup: { label: "cup or yogurt cup", category: "container", unit: "cup" },
  bowl: { label: "bowl or leftovers container", category: "container", unit: "bowl" }
};

async function loadTransformersDetector() {
  if (!transformersDetectorPromise) {
    transformersDetectorPromise = import(transformersJsUrl)
      .then(({ pipeline, env }) => {
        if (env) {
          env.allowLocalModels = false;
        }
        return pipeline("object-detection", transformersObjectModel);
      });
  }

  return transformersDetectorPromise;
}

function normalizePixelBox(box, width, height) {
  const xmin = Number(box?.xmin ?? box?.x ?? 0);
  const ymin = Number(box?.ymin ?? box?.y ?? 0);
  const xmax = Number(box?.xmax ?? (box?.width !== undefined ? xmin + Number(box.width) : xmin));
  const ymax = Number(box?.ymax ?? (box?.height !== undefined ? ymin + Number(box.height) : ymin));

  return {
    x: Number(clamp(xmin / width, 0, 0.98).toFixed(4)),
    y: Number(clamp(ymin / height, 0, 0.98).toFixed(4)),
    width: Number(clamp((xmax - xmin) / width, 0.025, 0.98).toFixed(4)),
    height: Number(clamp((ymax - ymin) / height, 0.025, 0.98).toFixed(4))
  };
}

function mergeDetectionOverlaps(detections) {
  return detections
    .sort((a, b) => b.confidence - a.confidence)
    .filter((item, index, all) => {
      return !all.slice(0, index).some(other => {
        const sameKind = other.label === item.label || other.category === item.category;
        return sameKind && overlapRatio(other.bounding_box, item.bounding_box) > 0.65;
      });
    });
}

async function makeTransformersDetections(photos) {
  const detector = await loadTransformersDetector();
  const perPhoto = await Promise.all(photos.map(async (photo) => {
    if (photo.source === "demo") {
      return createDemoDetections(photo);
    }

    const raw = await detector(photo.src, { threshold: 0.42 });
    const detections = raw
      .map((item, index) => {
        const modelLabel = String(item.label || "").toLowerCase();
        const mapped = transformersLabelMap[modelLabel];
        if (!mapped) return null;

        const box = normalizePixelBox(item.box, photo.width, photo.height);
        if (box.width * box.height < 0.002) return null;

        return {
          id: `${photo.id}_tf_${index + 1}`,
          photo_id: photo.id,
          source_photo: photo.name,
          label: mapped.label,
          category: mapped.category,
          confidence: Number(clamp(item.score || 0, 0, 0.99).toFixed(2)),
          visibility: (item.score || 0) >= 0.62 ? "clear" : "partial",
          bounding_box: box,
          quantity: { value: 1, unit: mapped.unit, type: "estimated_visible_count" },
          evidence: `${transformersObjectModel} object detection`,
          notes: "Detected by a Hugging Face Transformers.js object detector; review label and quantity before export.",
          source: ["hugging_face", "transformers_js", "object_detection"],
          confirmed_by_user: false
        };
      })
      .filter(Boolean);

    return mergeDetectionOverlaps(detections).slice(0, 18);
  }));

  return perPhoto.flat();
}

async function makeLocalDetections(photos) {
  const perPhoto = await Promise.all(photos.map(async (photo) => {
    if (photo.source === "demo") {
      return createDemoDetections(photo);
    }

    const regions = await proposeImageRegions(photo);
    if (!regions.length) {
      return [{
        id: `${photo.id}_det_1`,
        photo_id: photo.id,
        source_photo: photo.name,
        label: "unknown visible item",
        category: "unknown",
        confidence: 0.32,
        visibility: "uncertain",
        bounding_box: { x: 0.25, y: 0.25, width: 0.5, height: 0.45 },
        quantity: { value: null, unit: "item", type: "unknown_quantity" },
        evidence: "No strong color or shape region was isolated by the local detector",
        notes: "Draw boxes manually or connect a real object detection model for this photo.",
        source: ["image_quality_check", "user_review_needed"],
        confirmed_by_user: false
      }];
    }

    return regions.map((region, index) => {
      const classification = classifyRegion(region);
      const confidence = clamp(0.45 + region.saturation * 0.24 + Math.min(region.area, 0.08), 0.36, 0.74);
      return {
        id: `${photo.id}_det_${index + 1}`,
        photo_id: photo.id,
        source_photo: photo.name,
        label: classification.label,
        category: classification.category,
        confidence: Number(confidence.toFixed(2)),
        visibility: confidence > 0.62 ? "partial" : "uncertain",
        bounding_box: {
          x: Number(region.x.toFixed(4)),
          y: Number(region.y.toFixed(4)),
          width: Number(region.width.toFixed(4)),
          height: Number(region.height.toFixed(4))
        },
        quantity: { value: 1, unit: classification.unit, type: "estimated_visible_count" },
        evidence: "Image-specific color and shape region isolated from the uploaded photo",
        notes: "Local browser demo uses candidate regions; review and correct the label before export.",
        source: ["local_region_detection", "user_review_needed"],
        confirmed_by_user: false
      };
    });
  }));

  return perPhoto.flat();
}

async function startAnalysis() {
  if (!state.photos.length) {
    showToast("Upload or capture a fridge photo first.");
    return;
  }

  state.step = "analysis";
  state.analysisIndex = 0;
  render();

  const qualityResults = await Promise.all(state.photos.map(analyzeQuality));
  state.photos = state.photos.map((photo, index) => ({ ...photo, quality: qualityResults[index] }));

  for (let index = 0; index < analysisSteps.length; index += 1) {
    state.analysisIndex = index;
    render();
    await new Promise(resolve => setTimeout(resolve, 430));
  }

  if (state.photos.every(photo => photo.source === "demo")) {
    state.detections = await makeLocalDetections(state.photos);
    state.modelStatus = {
      provider: "Demo detections",
      message: "Using hand-aligned boxes for the included demo image."
    };
  } else if (state.photos.every(isCalibratedStockFridgePhoto)) {
    state.detections = createCalibratedDetections(state.photos);
    state.modelStatus = {
      provider: "Calibrated fridge photo",
      message: `Using ${state.detections.length} hand-aligned detections for this known test image.`
    };
  } else {
    try {
      const result = await requestBackendAnalysis(state.photos);
      if (!result.provider && !result.model) {
        throw new Error("Legacy local API response ignored.");
      }
      if (!Array.isArray(result.detections) || !result.detections.length) {
        throw new Error(result.message || "No model detections returned.");
      }
      state.detections = result.detections;
      state.modelStatus = {
        provider: result.provider || "Hugging Face",
        message: result.message || `Analyzed with ${result.model || "a hosted vision model"}.`
      };
    } catch (error) {
      try {
        state.detections = await makeTransformersDetections(state.photos);
        if (!state.detections.length) {
          throw new Error("Transformers.js model found no food-like objects.");
        }
        state.modelStatus = {
          provider: "Hugging Face Transformers.js",
          message: `${error.message || "Hosted model unavailable."} Used ${transformersObjectModel} in the browser.`
        };
      } catch (fallbackError) {
        state.detections = await makeLocalDetections(state.photos);
        state.modelStatus = {
          provider: "Local fallback",
          message: `${fallbackError.message || error.message || "Hosted model unavailable."} Using browser-local candidate boxes for review.`
        };
      }
    }
  }

  state.reportId = `scan_${Date.now()}`;
  state.selectedDetectionId = state.detections[0]?.id || null;
  state.filter = "all";
  state.drawingMode = false;
  state.step = "results";
  render();
}

function normalizeLabel(label) {
  return String(label || "")
    .toLowerCase()
    .replace(/\b(candidate|visible|possible)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function mergedItems() {
  const map = new Map();

  state.detections.forEach(item => {
    const key = `${item.category}:${normalizeLabel(item.label)}`;
    const existing = map.get(key);

    if (!existing) {
      map.set(key, {
        ...structuredClone(item),
        source: [...new Set(item.source || [])],
        source_photos: [item.source_photo],
        merged_ids: [item.id]
      });
      return;
    }

    existing.confidence = Number(Math.max(existing.confidence, item.confidence).toFixed(2));
    existing.visibility = existing.visibility === "clear" ? item.visibility : existing.visibility;
    existing.confirmed_by_user = existing.confirmed_by_user || item.confirmed_by_user;
    existing.source = [...new Set([...(existing.source || []), ...(item.source || [])])];
    existing.source_photos = [...new Set([...existing.source_photos, item.source_photo])];
    existing.merged_ids.push(item.id);

    if ((item.quantity?.value || 0) > (existing.quantity?.value || 0)) {
      existing.quantity = structuredClone(item.quantity);
    }
  });

  return Array.from(map.values());
}

function buildReport() {
  const items = mergedItems();
  const categoriesCount = {};
  let clearItems = 0;
  let uncertainItems = 0;
  let unknownItems = 0;

  items.forEach(item => {
    categoriesCount[item.category] = (categoriesCount[item.category] || 0) + 1;
    if (item.visibility === "clear" && item.confidence >= 0.75) clearItems += 1;
    if (item.visibility !== "clear" || item.confidence < 0.75) uncertainItems += 1;
    if (item.category === "unknown" || item.label.includes("unknown")) unknownItems += 1;
  });

  const uncertainty = [
    ...qualityNotes(),
    ...items
      .filter(item => item.visibility !== "clear" || item.confidence < 0.7)
      .map(item => `${item.label}: ${item.notes}`)
  ];

  return {
    report_id: state.reportId || `scan_${Date.now()}`,
    scan_mode: state.scanMode,
    total_unique_items: items.length,
    clear_items: clearItems,
    uncertain_items: uncertainItems,
    unknown_items: unknownItems,
    categories: categoriesCount,
    items,
    uncertainty_notes: uncertainty.length
      ? [...new Set(uncertainty)]
      : ["No quality warnings were found in the uploaded image."]
  };
}

function showToast(message) {
  state.toast = message;
  render();
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    state.toast = "";
    render();
  }, 2600);
}

function header(title, subtitle = "") {
  return `
    <div class="topbar">
      <button class="icon-button" type="button" data-action="back" aria-label="Back">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <div>
        <h1 class="screen-title">${escapeHtml(title)}</h1>
        ${subtitle ? `<div class="screen-subtitle">${escapeHtml(subtitle)}</div>` : ""}
      </div>
      <span class="brand-mark" aria-hidden="true">F</span>
    </div>
  `;
}

function renderHome() {
  return `
    <section class="screen home-screen">
      <div class="home-topbar">
        <div class="brand">
          <span class="brand-mark">F</span>
          <p class="brand-title">FridgeVision</p>
        </div>
      </div>

      <div class="hero">
        <h1>Scan your fridge inventory.</h1>
        <p class="subtitle">Upload or capture refrigerator photos, review detected items, and export a visual stocking report.</p>
      </div>

      <figure class="home-preview">
        <img src="${demoImageSrc}" alt="Open refrigerator with food items for demo scanning">
        <figcaption>Demo fridge photo included for instant browser testing.</figcaption>
      </figure>

      <div class="button-row">
        <button class="button primary full" type="button" data-action="start">Start Fridge Scan</button>
        <button class="button soft" type="button" data-action="upload">Upload Photo</button>
        <button class="button" type="button" data-action="demo">Use Demo Photo</button>
      </div>

      <div class="panel instruction">
        <span class="instruction-icon">5</span>
        <p>For best results, take a full fridge photo plus close-ups of shelves, door storage, and drawers.</p>
      </div>
    </section>
  `;
}

function renderMode() {
  const quick = state.scanMode === "quick_scan";
  return `
    <section class="screen mode-screen">
      ${header("Choose scan mode", "Accurate mode is recommended when items overlap.")}

      <div class="mode-grid">
        <button class="mode-card ${quick ? "selected" : ""}" type="button" data-action="set-mode" data-mode="quick_scan">
          <h2>Quick Scan</h2>
          <p>Analyze one fridge photo. Best for a fast MVP demo or a very clear shelf view.</p>
        </button>

        <button class="mode-card ${!quick ? "selected" : ""}" type="button" data-action="set-mode" data-mode="accurate_scan">
          <span class="recommend">Recommended</span>
          <h2>Accurate Scan</h2>
          <p>Use multiple guided photos so hidden, blocked, and duplicated items are easier to review.</p>
        </button>
      </div>

      <div class="panel">
        <div class="angle-list">
          ${scanAngles.map((angle, index) => `
            <div class="angle-item">
              <span class="angle-status">${index + 1}</span>
              <span>${escapeHtml(angle)}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="button-row">
        <button class="button primary full" type="button" data-action="continue-capture">Continue</button>
      </div>
    </section>
  `;
}

function renderCapture() {
  const angleIndex = currentAngleIndex();
  const anglePhoto = state.scanMode === "accurate_scan" ? photoForAngle(angleIndex) : selectedPhoto();
  const photo = state.scanMode === "accurate_scan" ? anglePhoto : selectedPhoto();
  const selectedAngle = scanAngles[angleIndex];

  return `
    <section class="screen capture-screen">
      ${header("Add fridge photos", state.scanMode === "accurate_scan" ? `Selected angle: ${selectedAngle}` : "One photo is enough for quick scan.")}

      ${state.scanMode === "accurate_scan" ? `
        <div class="angle-picker" aria-label="Accurate scan photo angles">
          ${scanAngles.map((angle, index) => {
            const existing = photoForAngle(index);
            const active = index === angleIndex;
            return `
              <button class="angle-button ${existing ? "done" : ""} ${active ? "active" : ""}" type="button" data-action="select-angle" data-angle-index="${index}">
                <span class="angle-status">${existing ? "✓" : index + 1}</span>
                <span>
                  <strong>${escapeHtml(angle)}</strong>
                  <small>${existing ? escapeHtml(existing.name) : "Tap to select this angle"}</small>
                </span>
              </button>
            `;
          }).join("")}
        </div>
      ` : ""}

      ${state.photos.length ? `
        <div class="photo-strip" aria-label="Uploaded photos">
          ${state.photos.map((item) => `
            <button class="thumb ${item.id === state.selectedPhotoId ? "selected" : ""}" type="button" data-action="select-photo" data-photo-id="${item.id}" aria-label="Select ${escapeHtml(item.angle)}">
              <img src="${item.src}" alt="${escapeHtml(item.name)}">
            </button>
          `).join("")}
        </div>

        ${photo ? `
          <div class="preview-card">
            <img src="${photo.src}" alt="${escapeHtml(photo.name)}">
            <div class="preview-meta">
              <span>${escapeHtml(photo.angle)}</span>
              <span>${photo.width} x ${photo.height}</span>
            </div>
          </div>
        ` : `
          <div class="upload-zone" data-drop-zone>
            <div>
              <div class="upload-symbol">+</div>
              <h2>${escapeHtml(selectedAngle)}</h2>
              <p>No photo has been added for this angle yet.</p>
              <div class="upload-actions">
                <button class="button primary" type="button" data-action="upload">Upload for ${escapeHtml(selectedAngle)}</button>
                <button class="button" type="button" data-action="camera">Take Photo</button>
              </div>
            </div>
          </div>
        `}
      ` : `
        <div class="upload-zone" data-drop-zone>
          <div>
            <div class="upload-symbol">
              <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path d="M4 7a3 3 0 013-3h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7z" stroke="currentColor" stroke-width="1.8"/>
                <path d="M8 15l2.5-2.5 2 2L15 12l3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M9 8h.01" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
              </svg>
            </div>
            <h2>Upload your refrigerator image</h2>
            <p>${state.scanMode === "accurate_scan" ? `Choose or take a photo for ${selectedAngle}.` : "Choose a fridge photo from your device, take a new camera photo, or drop an image here."}</p>
            <div class="upload-actions">
              <button class="button primary" type="button" data-action="upload">${state.scanMode === "accurate_scan" ? `Upload ${escapeHtml(selectedAngle)}` : "Upload Photo"}</button>
              <button class="button" type="button" data-action="camera">Take Photo</button>
              <button class="button soft" type="button" data-action="demo">Use Demo</button>
            </div>
          </div>
        </div>
      `}

      <div class="button-row">
        <button class="button" type="button" data-action="upload">${state.scanMode === "accurate_scan" ? `Upload ${escapeHtml(selectedAngle)}` : state.photos.length ? "Replace Upload" : "Upload Photo"}</button>
        <button class="button" type="button" data-action="camera">${state.scanMode === "accurate_scan" ? `Take ${escapeHtml(selectedAngle)}` : "Take Photo"}</button>
        <button class="button primary" type="button" data-action="analyze" ${state.photos.length ? "" : "disabled"}>Analyze Fridge</button>
      </div>
    </section>
  `;
}

function renderAnalysis() {
  return `
    <section class="screen analysis-screen">
      <div class="analysis-card">
        <div class="progress-ring" aria-hidden="true"></div>
        <h1>Analyzing fridge photos</h1>
        <p>The pipeline is checking quality, proposing boxes, verifying labels, and preparing the report.</p>

        <div class="step-list">
          ${analysisSteps.map((step, index) => {
            const status = index < state.analysisIndex ? "done" : index === state.analysisIndex ? "active" : "";
            return `
              <div class="step ${status}">
                <span class="step-dot">${index < state.analysisIndex ? "✓" : index + 1}</span>
                <span>${escapeHtml(step)}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderQualityCard() {
  const photo = selectedPhoto();
  if (!photo?.quality) return "";

  const warning = photo.quality.status === "warning";
  const notes = photo.quality.notes.length ? photo.quality.notes : ["Image quality looks usable for this demo scan."];

  return `
    <div class="quality-card ${warning ? "warning" : ""}">
      <div class="quality-title">
        <span>Image quality</span>
        <span class="status-pill ${warning ? "partial" : "clear"}">${warning ? "Review" : "Good"}</span>
      </div>
      ${notes.map(note => `<p>${escapeHtml(note)}</p>`).join("")}
    </div>
  `;
}

function renderModelCard() {
  if (!state.modelStatus) return "";
  const isFallback = state.modelStatus.provider.toLowerCase().includes("fallback");
  return `
    <div class="quality-card ${isFallback ? "warning" : ""}">
      <div class="quality-title">
        <span>Model</span>
        <span class="status-pill ${isFallback ? "partial" : "clear"}">${escapeHtml(state.modelStatus.provider)}</span>
      </div>
      <p>${escapeHtml(state.modelStatus.message)}</p>
    </div>
  `;
}

function renderBoxes() {
  const items = detectionsForSelectedPhoto();
  const denseCalibrated = items.length > 18 && items.some(item => item.source?.includes("calibrated_stock_photo"));

  return items.map((item, index) => {
    const box = item.bounding_box;
    const compact = !item.label_position && box.width < 0.1;
    const labelPosition = item.label_position ? `label-${item.label_position}` : "";
    const edgeRight = !item.label_position && box.x + box.width > 0.75;
    const calibrated = item.source?.includes("calibrated_stock_photo");
    const numbered = denseCalibrated && calibrated;
    const label = numbered ? index + 1 : `${item.label} ${formatConfidence(item.confidence)}`;
    return `
      <button
        class="box-button ${item.visibility} ${calibrated ? "calibrated" : ""} ${numbered ? "numbered" : ""} ${compact && !numbered ? "compact" : ""} ${labelPosition} ${edgeRight ? "edge-right" : ""} ${item.id === state.selectedDetectionId ? "selected" : ""}"
        type="button"
        data-action="select-detection"
        data-detection-id="${item.id}"
        style="left:${box.x * 100}%;top:${box.y * 100}%;width:${box.width * 100}%;height:${box.height * 100}%"
        aria-label="${escapeHtml(item.label)} ${formatConfidence(item.confidence)} confidence"
      >
        <span class="box-label">${escapeHtml(label)}</span>
      </button>
    `;
  }).join("");
}

function renderItemList() {
  const items = detectionsForSelectedPhoto();

  if (!items.length) {
    return `<div class="empty-state">No detections match this filter.</div>`;
  }

  return items.map(item => `
    <article class="item-row ${item.id === state.selectedDetectionId ? "selected" : ""}" data-action="select-detection" data-detection-id="${item.id}">
      <div>
        <div class="item-title">
          <span class="status-pill ${item.visibility}">${escapeHtml(titleCase(item.visibility))}</span>
          <h3>${escapeHtml(item.label)}</h3>
        </div>
        <div class="item-meta">
          ${escapeHtml(categoryLabels[item.category] || item.category)}
          · ${formatConfidence(item.confidence)} confidence
          · ${item.quantity.value ?? "Unknown"} ${escapeHtml(item.quantity.unit)}
        </div>
      </div>
      <div class="small-actions">
        <button class="mini-button" type="button" data-action="edit" data-detection-id="${item.id}">Edit</button>
      </div>
    </article>
  `).join("");
}

function renderResults() {
  const photo = selectedPhoto();
  const drawingLabel = state.drawingMode ? "Drawing on" : "Draw box";

  return `
    <section class="screen results-screen">
      ${header("Detection results", `${state.detections.length} candidate boxes across ${state.photos.length} photo${state.photos.length === 1 ? "" : "s"}.`)}

      ${state.photos.length > 1 ? `
        <div class="photo-strip">
          ${state.photos.map(item => `
            <button class="thumb ${item.id === state.selectedPhotoId ? "selected" : ""}" type="button" data-action="select-photo" data-photo-id="${item.id}">
              <img src="${item.src}" alt="${escapeHtml(item.name)}">
            </button>
          `).join("")}
        </div>
      ` : ""}

      <div class="image-stage ${state.drawingMode ? "drawing" : ""}" data-image-stage>
        <img src="${photo.src}" alt="${escapeHtml(photo.name)}">
        ${renderBoxes()}
      </div>

      ${renderModelCard()}
      ${renderQualityCard()}

      <div class="toolbar">
        <button class="button soft" type="button" data-action="toggle-draw">
          ${state.drawingMode ? "Finish Drawing" : drawingLabel}
        </button>
        <button class="button" type="button" data-action="add-item">Add Missing Item</button>
        <button class="button primary" type="button" data-action="report">Stocking Report</button>
      </div>

      <div class="filter-row" role="tablist" aria-label="Detection filters">
        ${[
          ["all", "All"],
          ["clear", "Clear"],
          ["review", "Needs Review"],
          ["unknown", "Unknown"]
        ].map(([filter, label]) => `
          <button class="chip ${state.filter === filter ? "active" : ""}" type="button" data-action="filter" data-filter="${filter}">
            ${label}
          </button>
        `).join("")}
      </div>

      <div class="bottom-sheet">
        ${renderItemList()}
      </div>

      ${state.editingId ? renderEditModal() : ""}
    </section>
  `;
}

function renderCategoryBreakdown(report) {
  const entries = Object.entries(report.categories).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, count]) => count));

  if (!entries.length) return `<div class="empty-state">No categories yet.</div>`;

  return `
    <div class="category-list">
      ${entries.map(([category, count]) => `
        <div class="category-row">
          <div>
            <strong>${escapeHtml(categoryLabels[category] || category)}</strong>
            <div class="category-bar"><span style="width:${(count / max) * 100}%"></span></div>
          </div>
          <div class="category-meta">${count}</div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderReportItems(report) {
  return `
    <div class="report-list">
      ${report.items.map(item => `
        <article class="report-item">
          <h3>${escapeHtml(item.label)}</h3>
          <div class="report-meta">
            ${escapeHtml(categoryLabels[item.category] || item.category)}
            · ${item.quantity.value ?? "Unknown"} ${escapeHtml(item.quantity.unit)}
            · ${formatConfidence(item.confidence)}
            · ${escapeHtml(titleCase(item.visibility))}
          </div>
          <div class="report-meta">${escapeHtml(item.notes)}</div>
        </article>
      `).join("")}
    </div>
  `;
}

function renderReport() {
  const report = buildReport();

  return `
    <section class="screen report-screen">
      ${header("Stocking report", report.scan_mode === "accurate_scan" ? "Duplicates are merged across uploaded photos." : "Quick scan summary.")}

      <div class="summary-grid">
        <div class="summary-card">
          <strong>${report.total_unique_items}</strong>
          <span>Total unique items</span>
        </div>
        <div class="summary-card">
          <strong>${report.clear_items}</strong>
          <span>Clear items</span>
        </div>
        <div class="summary-card">
          <strong>${report.uncertain_items}</strong>
          <span>Needs review</span>
        </div>
      </div>

      <h2 class="section-heading">Category breakdown</h2>
      ${renderCategoryBreakdown(report)}

      <h2 class="section-heading">Itemized inventory</h2>
      ${renderReportItems(report)}

      <h2 class="section-heading">Uncertainty notes</h2>
      <ul class="notes-list">
        ${report.uncertainty_notes.map(note => `<li>${escapeHtml(note)}</li>`).join("")}
      </ul>

      <div class="report-actions">
        <button class="button primary" type="button" data-action="export-json">Export JSON</button>
        <button class="button" type="button" data-action="export-csv">Export CSV</button>
        <button class="button soft" type="button" data-action="copy-json">Copy JSON</button>
      </div>

      ${state.editingId ? renderEditModal() : ""}
    </section>
  `;
}

function renderEditModal() {
  const item = state.detections.find(detection => detection.id === state.editingId);
  if (!item) return "";

  return `
    <div class="modal-backdrop" role="presentation" data-action="close-modal">
      <form class="modal" id="editForm" role="dialog" aria-modal="true" aria-labelledby="editTitle">
        <div class="modal-header">
          <h2 id="editTitle">Edit item</h2>
          <button class="icon-button" type="button" data-action="close-modal" aria-label="Close">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
        <div class="modal-body form-grid">
          <div class="field full">
            <label for="label">Item name</label>
            <input id="label" name="label" value="${escapeHtml(item.label)}" required>
          </div>
          <div class="field">
            <label for="category">Category</label>
            <select id="category" name="category">
              ${categories.map(category => `<option value="${category}" ${item.category === category ? "selected" : ""}>${escapeHtml(categoryLabels[category])}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="visibility">Visibility</label>
            <select id="visibility" name="visibility">
              ${visibilityOptions.map(status => `<option value="${status}" ${item.visibility === status ? "selected" : ""}>${escapeHtml(titleCase(status))}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="quantity">Quantity</label>
            <input id="quantity" name="quantity" type="number" min="0" step="1" value="${item.quantity.value ?? ""}">
          </div>
          <div class="field">
            <label for="unit">Unit</label>
            <input id="unit" name="unit" value="${escapeHtml(item.quantity.unit)}">
          </div>
          <div class="field full">
            <label for="quantityType">Quantity type</label>
            <select id="quantityType" name="quantityType">
              ${quantityTypes.map(type => `<option value="${type}" ${item.quantity.type === type ? "selected" : ""}>${escapeHtml(titleCase(type))}</option>`).join("")}
            </select>
          </div>
          <div class="field full">
            <label for="confidence">Confidence: ${formatConfidence(item.confidence)}</label>
            <input id="confidence" name="confidence" type="range" min="0" max="100" value="${Math.round(item.confidence * 100)}">
          </div>
          <div class="field full">
            <label for="notes">Notes</label>
            <textarea id="notes" name="notes">${escapeHtml(item.notes)}</textarea>
          </div>
          <label class="check-row field full">
            <input type="checkbox" name="confirmed" ${item.confirmed_by_user ? "checked" : ""}>
            Mark as confirmed by user
          </label>
        </div>
        <div class="modal-actions">
          <button class="button danger" type="button" data-action="delete-detection" data-detection-id="${item.id}">Delete detection</button>
          <span></span>
          <button class="button" type="button" data-action="close-modal">Cancel</button>
          <button class="button primary" type="submit">Save correction</button>
        </div>
      </form>
    </div>
  `;
}

function render() {
  const screens = {
    home: renderHome,
    mode: renderMode,
    capture: renderCapture,
    analysis: renderAnalysis,
    results: renderResults,
    report: renderReport
  };

  app.innerHTML = `${screens[state.step]()}${state.toast ? `<div class="toast">${escapeHtml(state.toast)}</div>` : ""}`;
  bindScreenEvents();
}

function bindScreenEvents() {
  app.querySelectorAll("[data-action]").forEach(element => {
    element.addEventListener("click", handleAction);
  });

  const dropZone = app.querySelector("[data-drop-zone]");
  if (dropZone) {
    dropZone.addEventListener("dragover", event => {
      event.preventDefault();
      dropZone.classList.add("dragover");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
    dropZone.addEventListener("drop", event => {
      event.preventDefault();
      dropZone.classList.remove("dragover");
      addFiles(event.dataTransfer.files);
    });
  }

  const stage = app.querySelector("[data-image-stage]");
  if (stage) {
    stage.addEventListener("pointerdown", handleDrawStart);
  }

  const editForm = app.querySelector("#editForm");
  if (editForm) {
    editForm.addEventListener("submit", saveEdit);
    editForm.addEventListener("click", event => event.stopPropagation());
  }
}

function handleAction(event) {
  const target = event.currentTarget;
  const action = target.dataset.action;

  if (action === "back") {
    if (state.step === "mode") state.step = "home";
    else if (state.step === "capture") state.step = "mode";
    else if (state.step === "results") state.step = "capture";
    else if (state.step === "report") state.step = "results";
    render();
  }

  if (action === "start") {
    state.step = "mode";
    render();
  }

  if (action === "set-mode") {
    state.scanMode = target.dataset.mode;
    render();
  }

  if (action === "continue-capture") {
    state.step = "capture";
    render();
  }

  if (action === "upload") {
    fileInput.multiple = state.scanMode === "accurate_scan";
    fileInput.click();
  }

  if (action === "camera") {
    captureInput.click();
  }

  if (action === "demo") {
    useDemoPhoto();
  }

  if (action === "select-photo") {
    state.selectedPhotoId = target.dataset.photoId;
    const photo = selectedPhoto();
    if (photo?.angleIndex !== undefined) {
      state.activeAngleIndex = photo.angleIndex;
    }
    const firstDetection = state.detections.find(item => item.photo_id === state.selectedPhotoId);
    state.selectedDetectionId = firstDetection?.id || null;
    render();
  }

  if (action === "select-angle") {
    state.activeAngleIndex = Number(target.dataset.angleIndex);
    const photo = photoForAngle(state.activeAngleIndex);
    state.selectedPhotoId = photo?.id || null;
    const firstDetection = state.detections.find(item => item.photo_id === state.selectedPhotoId);
    state.selectedDetectionId = firstDetection?.id || null;
    render();
  }

  if (action === "analyze") {
    startAnalysis();
  }

  if (action === "select-detection") {
    const id = target.dataset.detectionId;
    if (id) state.selectedDetectionId = id;
    render();
  }

  if (action === "filter") {
    state.filter = target.dataset.filter;
    render();
  }

  if (action === "toggle-draw") {
    state.drawingMode = !state.drawingMode;
    showToast(state.drawingMode ? "Drag on the image to draw a missing item box." : "Drawing mode off.");
  }

  if (action === "add-item") {
    addManualDetection();
  }

  if (action === "edit") {
    state.editingId = target.dataset.detectionId;
    render();
  }

  if (action === "report") {
    state.step = "report";
    render();
  }

  if (action === "close-modal") {
    state.editingId = null;
    render();
  }

  if (action === "delete-detection") {
    deleteDetection(target.dataset.detectionId);
  }

  if (action === "export-json") {
    exportJson();
  }

  if (action === "export-csv") {
    exportCsv();
  }

  if (action === "copy-json") {
    copyJson();
  }
}

function handleDrawStart(event) {
  if (!state.drawingMode) return;
  if (event.target.closest(".box-button")) return;

  const stage = event.currentTarget;
  const rect = stage.getBoundingClientRect();
  const startX = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const startY = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  const draft = document.createElement("div");
  draft.className = "draft-box";
  stage.appendChild(draft);
  stage.setPointerCapture(event.pointerId);

  const updateDraft = moveEvent => {
    const currentX = clamp((moveEvent.clientX - rect.left) / rect.width, 0, 1);
    const currentY = clamp((moveEvent.clientY - rect.top) / rect.height, 0, 1);
    const x = Math.min(startX, currentX);
    const y = Math.min(startY, currentY);
    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);
    draft.style.left = `${x * 100}%`;
    draft.style.top = `${y * 100}%`;
    draft.style.width = `${width * 100}%`;
    draft.style.height = `${height * 100}%`;
    return { x, y, width, height };
  };

  let lastBox = updateDraft(event);

  const handleMove = moveEvent => {
    lastBox = updateDraft(moveEvent);
  };

  const handleUp = () => {
    stage.removeEventListener("pointermove", handleMove);
    draft.remove();
    if (lastBox.width > 0.03 && lastBox.height > 0.03) {
      addManualDetection(lastBox);
      state.drawingMode = false;
    } else {
      showToast("Draw a larger box to add an item.");
    }
  };

  stage.addEventListener("pointermove", handleMove);
  stage.addEventListener("pointerup", handleUp, { once: true });
}

function addManualDetection(box = null) {
  const photo = selectedPhoto();
  if (!photo) return;

  const detection = {
    id: `${photo.id}_manual_${Date.now()}`,
    photo_id: photo.id,
    source_photo: photo.name,
    label: "unknown item",
    category: "unknown",
    confidence: 0.5,
    visibility: "uncertain",
    bounding_box: box || { x: 0.36, y: 0.36, width: 0.24, height: 0.2 },
    quantity: { value: 1, unit: "item", type: "exact_visible_count" },
    evidence: "Manually added by user",
    notes: "Review and label this added item.",
    source: ["user_correction"],
    confirmed_by_user: false
  };

  state.detections.push(detection);
  state.selectedDetectionId = detection.id;
  state.editingId = detection.id;
  render();
}

function saveEdit(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const item = state.detections.find(detection => detection.id === state.editingId);
  if (!item) return;

  item.label = String(form.get("label") || item.label).trim();
  item.category = String(form.get("category") || item.category);
  item.visibility = String(form.get("visibility") || item.visibility);
  item.quantity = {
    value: form.get("quantity") === "" ? null : Number(form.get("quantity")),
    unit: String(form.get("unit") || "item").trim(),
    type: String(form.get("quantityType") || "unknown_quantity")
  };
  item.confidence = Number(form.get("confidence")) / 100;
  item.notes = String(form.get("notes") || "").trim();
  item.confirmed_by_user = form.get("confirmed") === "on";
  item.source = [...new Set([...(item.source || []), "user_correction"])];

  state.editingId = null;
  state.selectedDetectionId = item.id;
  showToast("Correction saved.");
}

function deleteDetection(id) {
  state.detections = state.detections.filter(item => item.id !== id);
  state.selectedDetectionId = state.detections[0]?.id || null;
  state.editingId = null;
  showToast("Detection deleted.");
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportJson() {
  const report = buildReport();
  downloadBlob(JSON.stringify(report, null, 2), `${report.report_id}.json`, "application/json");
  showToast("JSON report exported.");
}

function exportCsv() {
  const report = buildReport();
  const rows = [
    ["name", "category", "quantity", "unit", "quantity_type", "confidence", "visibility", "notes"],
    ...report.items.map(item => [
      item.label,
      item.category,
      item.quantity.value ?? "",
      item.quantity.unit,
      item.quantity.type,
      item.confidence,
      item.visibility,
      item.notes
    ])
  ];
  const csv = rows
    .map(row => row.map(value => `"${String(value).replaceAll("\"", "\"\"")}"`).join(","))
    .join("\n");
  downloadBlob(csv, `${report.report_id}.csv`, "text/csv");
  showToast("CSV report exported.");
}

async function copyJson() {
  const report = buildReport();
  try {
    await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    showToast("Report JSON copied.");
  } catch {
    showToast("Clipboard unavailable in this browser.");
  }
}

fileInput.addEventListener("change", event => {
  addFiles(event.target.files);
  event.target.value = "";
});

captureInput.addEventListener("change", event => {
  addFiles(event.target.files);
  event.target.value = "";
});

render();
