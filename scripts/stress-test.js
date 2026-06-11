const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const root = path.resolve(__dirname, "..");
const casesPath = path.join(__dirname, "fridge-stress-cases.json");
const args = process.argv.slice(2);

function argValue(name, fallback = null) {
  const index = args.indexOf(name);
  if (index === -1 || index === args.length - 1) return fallback;
  return args[index + 1];
}

function hasFlag(name) {
  return args.includes(name);
}

function usage() {
  console.log([
    "Usage: node scripts/stress-test.js [options]",
    "",
    "Options:",
    "  --dry-run              Validate stress case metadata without network/API calls.",
    "  --base-url URL         FridgeVision server URL. Default: http://127.0.0.1:4173",
    "  --limit N              Run only the first N online cases.",
    "  --case ID              Run one named case from scripts/fridge-stress-cases.json.",
    "  --local PATH           Run one local image file instead of online cases.",
    "  --no-start-server      Require an already-running dev server.",
    "  --json PATH            Write detailed results to a JSON file.",
    "",
    "For real model accuracy, start the server with GEMINI_API_KEY and/or HF_TOKEN set."
  ].join("\n"));
}

if (hasFlag("--help") || hasFlag("-h")) {
  usage();
  process.exit(0);
}

function readCases() {
  const data = JSON.parse(fs.readFileSync(casesPath, "utf8"));
  if (!Array.isArray(data.cases)) {
    throw new Error("scripts/fridge-stress-cases.json must contain a cases array.");
  }
  return data.cases;
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function inferMimeFromUrl(url) {
  const clean = String(url || "").split("?")[0].toLowerCase();
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      headers: {
        "User-Agent": "FridgeVisionStressTest/1.0 (+local)",
        "Accept": "image/avif,image/webp,image/png,image/jpeg,text/html;q=0.8,*/*;q=0.5",
        ...(options.headers || {})
      },
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeout);
  }
}

function extractImageUrlFromHtml(html, pageUrl) {
  const metaTags = html.match(/<meta\s+[^>]*>/gi) || [];
  for (const tag of metaTags) {
    const isImageMeta = /(?:property|name)=["'](?:og:image|twitter:image|twitter:image:src)["']/i.test(tag);
    if (!isImageMeta) continue;
    const content = /content=["']([^"']+)["']/i.exec(tag);
    if (content?.[1]) return new URL(decodeHtml(content[1]), pageUrl).href;
  }

  const imageTags = html.match(/<img\s+[^>]*>/gi) || [];
  const preferred = imageTags.find(tag => {
    const text = normalizeText(tag);
    return /(fridge|refrigerator|condiment|produce|food)/.test(text);
  }) || imageTags[0];

  if (!preferred) return null;

  const source = /(?:src|data-src|data-lazy-src)=["']([^"']+)["']/i.exec(preferred);
  if (!source?.[1]) return null;
  return new URL(decodeHtml(source[1]), pageUrl).href;
}

function readJpegSize(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset < buffer.length - 9) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    const isSof = [
      0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
      0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf
    ].includes(marker);

    if (isSof) {
      return {
        width: buffer.readUInt16BE(offset + 7),
        height: buffer.readUInt16BE(offset + 5)
      };
    }

    offset += 2 + length;
  }
  return null;
}

function readPngSize(buffer) {
  const signature = "89504e470d0a1a0a";
  if (buffer.subarray(0, 8).toString("hex") !== signature) return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20)
  };
}

function readImageSize(buffer, mime) {
  if (mime.includes("png")) return readPngSize(buffer) || { width: 1024, height: 1024 };
  if (mime.includes("jpeg") || mime.includes("jpg")) return readJpegSize(buffer) || { width: 1024, height: 1024 };
  return { width: 1024, height: 1024 };
}

async function downloadImage(testCase) {
  let imageUrl = testCase.imageUrl;

  if (!imageUrl && testCase.sourcePage) {
    const pageResponse = await fetchWithTimeout(testCase.sourcePage, {}, 30000);
    if (!pageResponse.ok) {
      throw new Error(`Source page returned ${pageResponse.status}`);
    }
    const html = await pageResponse.text();
    imageUrl = extractImageUrlFromHtml(html, testCase.sourcePage);
    if (!imageUrl) throw new Error("Could not find an image URL on source page.");
  }

  if (!imageUrl) throw new Error("No imageUrl or scrapeable sourcePage was provided.");

  let response = await fetchWithTimeout(imageUrl, {}, 45000);
  const contentType = response.headers.get("content-type") || "";

  if (response.ok && contentType.includes("text/html")) {
    const html = await response.text();
    const scraped = extractImageUrlFromHtml(html, imageUrl);
    if (!scraped) throw new Error("URL returned HTML and no image could be scraped.");
    imageUrl = scraped;
    response = await fetchWithTimeout(imageUrl, {}, 45000);
  }

  if (!response.ok) {
    throw new Error(`Image download returned ${response.status}`);
  }

  const mime = (response.headers.get("content-type") || inferMimeFromUrl(imageUrl)).split(";")[0];
  if (!mime.startsWith("image/")) {
    throw new Error(`Downloaded content was not an image (${mime}).`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  const size = readImageSize(bytes, mime);
  return {
    imageUrl,
    mime,
    bytes,
    width: size.width,
    height: size.height,
    dataUrl: `data:${mime};base64,${bytes.toString("base64")}`
  };
}

async function probeServer(baseUrl) {
  try {
    const response = await fetchWithTimeout(baseUrl, { headers: { Accept: "text/html" } }, 2000);
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureServer(baseUrl) {
  if (await probeServer(baseUrl)) return null;
  if (hasFlag("--no-start-server")) {
    throw new Error(`No server responded at ${baseUrl}. Run npm run dev first.`);
  }

  const child = spawn(process.execPath, ["server.js"], {
    cwd: root,
    env: process.env,
    stdio: "ignore",
    windowsHide: true
  });

  for (let attempt = 0; attempt < 40; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 250));
    if (await probeServer(baseUrl)) return child;
    if (child.exitCode !== null) break;
  }

  child.kill();
  throw new Error(`Started server.js, but ${baseUrl} did not become reachable.`);
}

async function analyzeCase(baseUrl, testCase, image) {
  const payload = {
    scan_mode: "accurate_scan",
    photos: [{
      id: `stress_${testCase.id}`,
      name: `${testCase.id}.jpg`,
      angle: testCase.angle || "Full fridge",
      angleIndex: testCase.angle === "Fridge door" ? 3 : 0,
      source: "stress_url",
      width: image.width,
      height: image.height,
      analysis_width: image.width,
      analysis_height: image.height,
      image_data: image.dataUrl
    }]
  };

  const response = await fetchWithTimeout(`${baseUrl.replace(/\/$/, "")}/api/analyze-fridge`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(payload)
  }, 120000);

  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Analysis returned non-JSON: ${text.slice(0, 120)}`);
  }

  if (!response.ok) {
    throw new Error(json.error || `Analysis returned ${response.status}`);
  }

  return json;
}

function isVagueDetection(item) {
  const label = normalizeText(item.label);
  if (["unknown container", "plastic container", "leftovers container", "food package"].includes(label)) {
    return false;
  }
  return /\b(possible|candidate|unknown visible|food item|visible item|object|item|produce|package|container|bottle|jar)\b/.test(label);
}

function detectionMatchesExpected(item, expected) {
  const label = normalizeText(item.label);
  const category = normalizeText(item.category);
  const target = normalizeText(expected);
  if (!target) return false;
  return label.includes(target) || target.includes(label) || category === target;
}

function isEdgeDetection(item) {
  const box = item.bounding_box || {};
  const x = Number(box.x);
  const width = Number(box.width);
  if (!Number.isFinite(x) || !Number.isFinite(width)) return false;
  return x <= 0.22 || x + width >= 0.78;
}

function scoreCase(testCase, result) {
  const detections = Array.isArray(result.detections) ? result.detections : [];
  const expectedLabels = Array.isArray(testCase.expectedLabels) ? testCase.expectedLabels : [];
  const expectedHits = expectedLabels.filter(expected =>
    detections.some(item => detectionMatchesExpected(item, expected))
  );
  const vagueCount = detections.filter(isVagueDetection).length;
  const edgeCount = detections.filter(isEdgeDetection).length;
  const vagueRate = detections.length ? vagueCount / detections.length : 1;
  const minDetections = Number(testCase.minDetections || 4);
  const minExpectedHits = Number(testCase.minExpectedHits || Math.ceil(expectedLabels.length * 0.45));
  const minEdgeDetections = Number(testCase.minEdgeDetections || (testCase.focus === "door" ? 2 : 0));
  const maxVagueRate = Number(testCase.maxVagueRate || 0.35);

  const failures = [];
  if (detections.length < minDetections) failures.push(`only ${detections.length}/${minDetections} detections`);
  if (expectedHits.length < minExpectedHits) failures.push(`only ${expectedHits.length}/${minExpectedHits} expected-label hits`);
  if (edgeCount < minEdgeDetections) failures.push(`only ${edgeCount}/${minEdgeDetections} edge/door detections`);
  if (vagueRate > maxVagueRate) failures.push(`vague label rate ${(vagueRate * 100).toFixed(0)}% > ${(maxVagueRate * 100).toFixed(0)}%`);

  return {
    id: testCase.id,
    provider: result.provider || "unknown",
    model: result.model || "unknown",
    detections: detections.length,
    expectedHits,
    expectedTotal: expectedLabels.length,
    edgeDetections: edgeCount,
    vagueRate,
    labels: detections.map(item => item.label),
    errors: result.errors || [],
    passed: failures.length === 0,
    failures
  };
}

function localCaseFromPath(filePath) {
  const absolutePath = path.resolve(root, filePath);
  const bytes = fs.readFileSync(absolutePath);
  const mime = inferMimeFromUrl(absolutePath);
  const size = readImageSize(bytes, mime);
  return {
    testCase: {
      id: `local-${path.basename(filePath).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
      angle: "Full fridge",
      focus: "local",
      expectedLabels: [],
      minDetections: 1,
      minExpectedHits: 0,
      maxVagueRate: 1
    },
    image: {
      imageUrl: absolutePath,
      mime,
      bytes,
      width: size.width,
      height: size.height,
      dataUrl: `data:${mime};base64,${bytes.toString("base64")}`
    }
  };
}

function printCaseResult(score) {
  const status = score.passed ? "PASS" : "FAIL";
  const vague = `${Math.round(score.vagueRate * 100)}%`;
  const hits = `${score.expectedHits.length}/${score.expectedTotal}`;
  console.log(`${status} ${score.id}: ${score.detections} boxes, ${hits} expected hits, ${score.edgeDetections} edge boxes, ${vague} vague labels`);
  if (score.failures.length) console.log(`  Failures: ${score.failures.join("; ")}`);
  if (score.labels.length) console.log(`  Labels: ${score.labels.slice(0, 12).join(", ")}`);
  if (score.errors.length) console.log(`  Model errors: ${score.errors.slice(0, 2).join(" | ")}`);
}

async function main() {
  const baseUrl = argValue("--base-url", process.env.FRIDGEVISION_BASE_URL || "http://127.0.0.1:4173");
  const outputJson = argValue("--json");
  const localPath = argValue("--local");
  const requestedCase = argValue("--case");
  const limit = Number(argValue("--limit", "0"));

  let cases = readCases();
  if (requestedCase) cases = cases.filter(item => item.id === requestedCase);
  if (limit > 0) cases = cases.slice(0, limit);

  if (!cases.length && !localPath) {
    throw new Error(requestedCase ? `No stress case found with id ${requestedCase}.` : "No stress cases found.");
  }

  if (hasFlag("--dry-run")) {
    const missing = cases.filter(item => !item.id || (!item.imageUrl && !item.sourcePage));
    if (missing.length) {
      throw new Error(`Invalid stress cases: ${missing.map(item => item.id || "unnamed").join(", ")}`);
    }
    console.log(`Dry run passed: ${cases.length} online stress cases are configured.`);
    return;
  }

  let serverProcess = null;
  const detailedResults = [];
  try {
    serverProcess = await ensureServer(baseUrl);
    const runItems = [];

    if (localPath) {
      runItems.push(localCaseFromPath(localPath));
    } else {
      for (const testCase of cases) {
        try {
          const image = await downloadImage(testCase);
          runItems.push({ testCase, image });
        } catch (error) {
          const failed = {
            id: testCase.id,
            passed: false,
            detections: 0,
            expectedHits: [],
            expectedTotal: testCase.expectedLabels?.length || 0,
            edgeDetections: 0,
            vagueRate: 1,
            labels: [],
            errors: [error.message],
            failures: [`download failed: ${error.message}`]
          };
          detailedResults.push(failed);
          printCaseResult(failed);
        }
      }
    }

    for (const { testCase, image } of runItems) {
      try {
        const result = await analyzeCase(baseUrl, testCase, image);
        const score = scoreCase(testCase, result);
        detailedResults.push(score);
        printCaseResult(score);
      } catch (error) {
        const failed = {
          id: testCase.id,
          passed: false,
          detections: 0,
          expectedHits: [],
          expectedTotal: testCase.expectedLabels?.length || 0,
          edgeDetections: 0,
          vagueRate: 1,
          labels: [],
          errors: [error.message],
          failures: [`analysis failed: ${error.message}`]
        };
        detailedResults.push(failed);
        printCaseResult(failed);
      }
    }

    const passed = detailedResults.filter(item => item.passed).length;
    const failed = detailedResults.length - passed;
    const totalDetections = detailedResults.reduce((sum, item) => sum + item.detections, 0);
    const averageVagueRate = detailedResults.length
      ? detailedResults.reduce((sum, item) => sum + item.vagueRate, 0) / detailedResults.length
      : 0;

    console.log("");
    console.log(`Stress summary: ${passed}/${detailedResults.length} passed, ${failed} failed, ${totalDetections} total detections, ${Math.round(averageVagueRate * 100)}% average vague-label rate.`);

    if (outputJson) {
      fs.writeFileSync(path.resolve(root, outputJson), JSON.stringify({
        baseUrl,
        generatedAt: new Date().toISOString(),
        results: detailedResults
      }, null, 2));
    }

    if (failed) process.exitCode = 1;
  } finally {
    if (serverProcess) serverProcess.kill();
  }
}

main().catch(error => {
  console.error(`Stress test failed: ${error.message}`);
  process.exit(1);
});
