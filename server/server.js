/**
 * ai4see Medical X-Ray Dataset Manager — Backend Server
 * 
 * Express server providing REST APIs for managing medical X-ray images
 * across multiple anatomical categories. Features include:
 * - Image CRUD operations with file upload (multer)
 * - Category management (create, rename, delete)
 * - Statistics & analytics endpoints
 * - CSV/PDF export of statistics
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Import route modules
const imageRoutes = require('./routes/images');
const categoryRoutes = require('./routes/categories');
const statsRoutes = require('./routes/stats');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────

// Enable CORS for frontend dev server
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  credentials: true
}));

// Parse JSON request bodies
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded images as static files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// ─── API Routes ──────────────────────────────────────────────────────────────

app.use('/api/images', imageRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/stats', statsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Error Handling ──────────────────────────────────────────────────────────

// 404 handler
app.use((req, res, next) => {
  // Only send 404 for API routes, skip middleware chain for non-API routes
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Route not found' });
  }
  next();
});

// Global error handler (including multer errors)
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);

  // Handle Multer-specific errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'File too large. Maximum size is 50MB.' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: 'Unexpected file field name. Use "files" as the field name.' });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  // Handle generic errors
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// ─── Start Server ────────────────────────────────────────────────────────────

const server = app.listen(PORT, () => {
  console.log(`\n🏥 ai4see Dataset Manager API running on http://localhost:${PORT}`);
  console.log(`📁 Uploads directory: ${uploadsDir}\n`);
});

// Handle port already in use
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use.`);
    console.error(`   Run: npx kill-port ${PORT}  — then try again.\n`);
    process.exit(1);
  }
  throw err;
});

module.exports = app;
