# FridgeVision

FridgeVision is a mobile-first browser app for the fridge inventory workflow in the project outline. It supports camera capture or gallery upload, image quality warnings, candidate detection boxes, manual correction, missing-item box drawing, and JSON/CSV stocking report export.

## Run locally

```bash
npm run dev
```

Then open:

```text
http://127.0.0.1:4173
```

No package install is required.

## Test locally

```bash
npm test
```

Run the real-photo stress harness:

```bash
$env:GEMINI_API_KEY="your_key_here"
$env:HF_TOKEN="hf_your_token_here"
npm run stress
```

The stress harness downloads the online fridge photos listed in `scripts/fridge-stress-cases.json`, sends them through `/api/analyze-fridge`, and fails cases with too few boxes, too many vague labels, or poor door/edge coverage. Use a quick metadata-only check with:

```bash
npm run stress:dry-run
```

## What is implemented

- Home screen with Start Fridge Scan, Upload Photo, and demo photo actions
- Quick Scan and Accurate Scan modes
- Selectable Accurate Scan slots for full fridge, left shelves, right shelves, fridge door, and bottom drawer
- Camera capture and gallery upload for refrigerator images
- Multi-photo upload for Accurate Scan
- Local image preview and quality checks
- Local `/api/analyze-fridge`, `/api/verify-detections`, and `/api/export-report` endpoints
- Hugging Face model path for uploaded photos:
  - Gemini vision analysis (`gemini-3.5-flash`) when `GEMINI_API_KEY` is configured
  - Server-side Grounding DINO (`IDEA-Research/grounding-dino-base`) when `HF_TOKEN` or `HUGGINGFACE_TOKEN` is configured
  - Browser-side Transformers.js object detection (`Xenova/detr-resnet-50`) when the hosted server model is unavailable
  - Local color/shape candidates only as the final fallback
- Stress-test cases covering full fridges, cluttered shelves, produce-heavy images, and fridge-door condiment shelves
- Hand-aligned demo bounding boxes plus model-generated candidate boxes for uploaded photos
- Bounding box overlay with labels and confidence scores
- Manual missing-item box drawing
- Editable labels, categories, quantities, visibility, confidence, and notes
- Delete false detections and mark corrections as user-confirmed
- Stocking report with category counts, uncertainty notes, merged duplicate labels, JSON export, CSV export, and copy JSON

The current analysis is a runnable local demo of the intended hybrid pipeline. The built-in demo image uses fixed, hand-aligned detections. User uploads first try Gemini vision analysis with a fridge-specific prompt that scans shelves, drawers, and door bins, plus a hosted Hugging Face Grounding DINO detector through the local Node server. If those hosted paths are unavailable, the app tries a Hugging Face Transformers.js object detector in the browser, then falls back to local color/shape candidates. A production version would add OCR/barcode scanning, stronger duplicate merging, segmentation masks, and LLM verification.

## Gemini configuration

For Gemini-backed uploaded-photo analysis, set a Gemini API key before starting the server:

```bash
$env:GEMINI_API_KEY="your_key_here"
npm run dev
```

Optional model override:

```bash
$env:GEMINI_MODEL="gemini-3.5-flash"
```

## Hugging Face configuration

For the hosted Hugging Face detector, set a Hugging Face token before starting the server:

```bash
$env:HF_TOKEN="hf_your_token_here"
npm run dev
```

Optional model override:

```bash
$env:HF_DETECTION_MODEL="IDEA-Research/grounding-dino-base"
```

The app also uses the browser-side `Xenova/detr-resnet-50` model as a no-token fallback. Food-101 classifiers such as `nateraw/food` and `onnx-community/swin-finetuned-food101-ONNX` were evaluated as possible additions, but they are better at plated dishes than grocery-style fridge inventory, so they are not the main detection path.
