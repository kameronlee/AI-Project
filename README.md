# FridgeVision

FridgeVision is a mobile-friendly web app that identifies food and other items from photos of a refrigerator. Users can review and correct the detections before exporting an inventory as JSON or CSV.

## How it works

Quick Scan uses a single photo. Accurate Scan accepts multiple photos of the shelves, door, and bottom drawer. Photos can be taken directly in the app or uploaded from a device.

The app checks image quality and draws bounding boxes around detected items. Users can add missed items, remove incorrect detections, and edit labels, categories, quantities, visibility, confidence scores, and notes. The final report groups items by category, merges duplicate labels, and flags uncertain detections.

### Object detection

The app uses the following models, depending on which services are available:

- Gemini Vision (`gemini-3.5-flash`) with a prompt specific to refrigerator inventory.
- Grounding DINO (`IDEA-Research/grounding-dino-base`) through the Hugging Face API.
- DETR (`Xenova/detr-resnet-50`) through Transformers.js in the browser.
- Local color and shape detection as a final fallback.

The built-in demo uses manually placed bounding boxes. Uploaded photos use the detection pipeline above.

## Running locally

Requires Node.js. No package installation is needed.

```bash
git clone https://github.com/kameronlee/AI-Project.git
cd AI-Project
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173).

To enable Gemini and Hugging Face detection, set the API credentials before starting the server. In PowerShell:

```powershell
$env:GEMINI_API_KEY="your_key_here"
$env:HF_TOKEN="your_token_here"
npm run dev
```

Both credentials are optional. `HUGGINGFACE_TOKEN` is also accepted in place of `HF_TOKEN`. To use different models, set `GEMINI_MODEL` or `HF_DETECTION_MODEL`.

## Testing

```bash
npm test
npm run stress
npm run stress:dry-run
```

The stress test uses real refrigerator photos listed in [scripts/fridge-stress-cases.json](scripts/fridge-stress-cases.json). It checks detection counts, vague labels, and coverage of door bins and image edges. Set the API credentials above to test hosted models. The dry run checks test-case metadata without running detection.

## API

The local Node.js server exposes three endpoints:

- `/api/analyze-fridge`
- `/api/verify-detections`
- `/api/export-report`

## Limitations

This is a local prototype. Detection accuracy varies with image quality and clutter, and some items still need manual correction. OCR, barcode scanning, segmentation, improved duplicate merging, and LLM-based verification are possible future additions.

Food-101 classifiers were also evaluated, but they were better suited to prepared dishes than individual grocery items.
