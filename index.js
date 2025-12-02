// backend/index.js
// Fő belépési pont az AI AutoBuilder backendhez.
// - POST /api/run      → generál egy új csomagot (JSON + CSV + HTML stb.) és ZIP-et
// - GET  /api/download/:id → letölti a ZIP fájlt
//
// Lokálban: http://localhost:4000
// Hostingon (Render): process.env.PORT alapján fut.

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const archiver = require('archiver');

const { run: runWorkflow } = require('./workflow/orchestrator');

const app = express();

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Kimeneti mappa beállítása ---
const OUTPUT_ROOT = path.join(__dirname, 'output');
if (!fs.existsSync(OUTPUT_ROOT)) {
  fs.mkdirSync(OUTPUT_ROOT, { recursive: true });
}

// Egyszerű egészség-ellenőrzés
app.get('/health', (req, res) => {
  res.json({ ok: true, status: 'AI AutoBuilder backend is running.' });
});

// --- Fő endpoint: /api/run ---
app.post('/api/run', async (req, res) => {
  try {
    const {
      niche = 'general niche',
      storeName = 'My Auto Store',
      budget = 20,
      channels = { facebook: true, google: true },
      oneClick = false,
    } = req.body || {};

    console.log('Új /api/run kérés:', {
      niche,
      storeName,
      budget,
      channels,
      oneClick,
    });

    const id = uuidv4();
    const runDir = path.join(OUTPUT_ROOT, id);

    fs.mkdirSync(runDir, { recursive: true });

    // futtatjuk a fő folyamatot (market → products → stb.)
    await runWorkflow({
      niche,
      storeName,
      budget,
      channels,
      oneClick,
      outDir: runDir,
    });

    // ZIP fájl készítése
    const zipPath = path.join(OUTPUT_ROOT, `${id}.zip`);

    await createZipFromDirectory(runDir, zipPath);

    console.log('Futás kész, ID:', id);

    res.json({
      ok: true,
      id,
      download: `/api/download/${id}`,
    });
  } catch (err) {
    console.error('Hiba az /api/run során:', err);
    res.status(500).json({
      ok: false,
      error: err.message || 'Unknown error',
    });
  }
});

// --- Letöltés endpoint: /api/download/:id ---
app.get('/api/download/:id', (req, res) => {
  const { id } = req.params;
  const zipPath = path.join(OUTPUT_ROOT, `${id}.zip`);

  if (!fs.existsSync(zipPath)) {
    return res.status(404).json({
      ok: false,
      error: 'ZIP file not found for this id',
    });
  }

  res.download(zipPath, `${id}.zip`, (err) => {
    if (err) {
      console.error('Hiba a letöltés közben:', err);
    }
  });
});

// --- Helper: könyvtár → ZIP ---
function createZipFromDirectory(srcDir, zipPath) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      console.log(`ZIP kész: ${zipPath} (${archive.pointer()} bytes)`);
      resolve();
    });

    output.on('error', (err) => {
      console.error('ZIP output error:', err);
      reject(err);
    });

    archive.on('error', (err) => {
      console.error('ZIP archive error:', err);
      reject(err);
    });

    archive.pipe(output);
    archive.directory(srcDir, false);
    archive.finalize();
  });
}

// --- Szerver indítása (lokál vagy hosting szerint) ---
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`AI AutoBuilder backend running on http://localhost:${PORT}`);
});
