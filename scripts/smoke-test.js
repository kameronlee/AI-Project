const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const requiredFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "server.js",
  "scripts/fridge-stress-cases.json",
  "scripts/stress-test.js",
  "assets/demo-fridge.png",
  "docs/fridgevision-concept.png"
];

const missing = requiredFiles.filter(file => !fs.existsSync(path.join(root, file)));

if (missing.length) {
  console.error(`Missing required files: ${missing.join(", ")}`);
  process.exit(1);
}

const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");
const requiredFeatures = [
  "Upload Photo",
  "Take Photo",
  "Analyze Fridge",
  "Draw box",
  "Export JSON",
  "Stocking report"
];

const absentFeatures = requiredFeatures.filter(feature => !appJs.includes(feature) && !fs.readFileSync(path.join(root, "index.html"), "utf8").includes(feature));

if (absentFeatures.length) {
  console.error(`Missing feature text: ${absentFeatures.join(", ")}`);
  process.exit(1);
}

console.log("Smoke test passed: FridgeVision files and core feature labels are present.");
