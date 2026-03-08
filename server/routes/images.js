/**
 * Image Routes
 * 
 * Handles all image-related API endpoints:
 * - GET /api/images — List images with search, filter, sort
 * - POST /api/images — Upload new image(s)
 * - DELETE /api/images/:id — Delete single image
 * - POST /api/images/bulk-delete — Bulk delete images
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { db, saveDB } = require('../data/database');

// ─── Multer Configuration ────────────────────────────────────────────────────

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Preserve original extension, add unique prefix
    const uniqueName = `${Date.now()}-${uuidv4().slice(0, 8)}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  fileFilter: (req, file, cb) => {
    // Accept common image formats + DICOM
    const allowed = /jpeg|jpg|png|gif|bmp|webp|tiff|dcm|dicom/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    if (allowed.test(ext) || allowed.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type .${ext} is not supported`), false);
    }
  }
});

// ─── GET /api/images ─────────────────────────────────────────────────────────

/**
 * List all images with optional filtering, searching, and sorting
 * 
 * Query params:
 *   search — filter by filename or tag (case-insensitive)
 *   category — filter by category name
 *   categoryId — filter by category ID
 *   tag — filter by specific tag
 *   sort — one of: name, date, category, size (default: date)
 *   order — asc or desc (default: desc)
 */
router.get('/', (req, res) => {
  try {
    let { search, category, categoryId, tag, sort = 'date', order = 'desc' } = req.query;
    let images = [...db.images];

    // Filter by search term (filename or tags)
    if (search) {
      const term = search.toLowerCase();
      images = images.filter(img =>
        img.filename.toLowerCase().includes(term) ||
        img.originalName.toLowerCase().includes(term) ||
        img.tags.some(t => t.toLowerCase().includes(term)) ||
        img.categoryName.toLowerCase().includes(term)
      );
    }

    // Filter by category name
    if (category) {
      images = images.filter(img =>
        img.categoryName.toLowerCase() === category.toLowerCase()
      );
    }

    // Filter by category ID
    if (categoryId) {
      images = images.filter(img => img.categoryId === categoryId);
    }

    // Filter by tag
    if (tag) {
      images = images.filter(img =>
        img.tags.some(t => t.toLowerCase() === tag.toLowerCase())
      );
    }

    // Sort images
    images.sort((a, b) => {
      let comparison = 0;
      switch (sort) {
        case 'name':
          comparison = a.filename.localeCompare(b.filename);
          break;
        case 'date':
          comparison = new Date(a.uploadedAt) - new Date(b.uploadedAt);
          break;
        case 'category':
          comparison = a.categoryName.localeCompare(b.categoryName);
          break;
        case 'size':
          comparison = a.size - b.size;
          break;
        default:
          comparison = new Date(a.uploadedAt) - new Date(b.uploadedAt);
      }
      return order === 'asc' ? comparison : -comparison;
    });

    res.json({
      total: images.length,
      images
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch images', message: err.message });
  }
});

// ─── GET /api/images/:id ─────────────────────────────────────────────────────

/**
 * Get single image by ID
 */
router.get('/:id', (req, res) => {
  const image = db.images.find(img => img.id === req.params.id);
  if (!image) {
    return res.status(404).json({ error: 'Image not found' });
  }
  res.json(image);
});

// ─── POST /api/images ────────────────────────────────────────────────────────

/**
 * Upload one or more images
 * 
 * Form data:
 *   files — image file(s)
 *   categoryId — target category ID
 *   tags — comma-separated tags (optional)
 */
router.post('/', upload.array('files', 20), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const { categoryId, tags = '' } = req.body;
    const category = db.categories.find(c => c.id === categoryId);

    if (!category) {
      // Clean up uploaded files if category is invalid
      req.files.forEach(f => {
        try { fs.unlinkSync(f.path); } catch (e) { }
      });
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const parsedTags = tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [];
    const newImages = [];

    req.files.forEach(file => {
      const newImage = {
        id: uuidv4(),
        filename: file.filename,
        originalName: file.originalname,
        categoryId: category.id,
        categoryName: category.name,
        tags: parsedTags,
        size: file.size,
        mimetype: file.mimetype,
        width: 0,  // Would need image processing library for actual dimensions
        height: 0,
        uploadedAt: new Date().toISOString(),
        filepath: `/uploads/${file.filename}`
      };
      db.images.push(newImage);
      newImages.push(newImage);
    });

    saveDB(db);

    res.status(201).json({
      message: `${newImages.length} image(s) uploaded successfully`,
      images: newImages
    });
  } catch (err) {
    res.status(500).json({ error: 'Upload failed', message: err.message });
  }
});

// ─── DELETE /api/images/:id ──────────────────────────────────────────────────

/**
 * Delete a single image by ID
 */
router.delete('/:id', (req, res) => {
  try {
    const index = db.images.findIndex(img => img.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Image not found' });
    }

    const [deleted] = db.images.splice(index, 1);

    // Try to delete actual file from disk
    const filePath = path.join(__dirname, '..', 'uploads', deleted.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    saveDB(db);

    res.json({ message: 'Image deleted', image: deleted });
  } catch (err) {
    res.status(500).json({ error: 'Delete failed', message: err.message });
  }
});

// ─── POST /api/images/bulk-delete ────────────────────────────────────────────

/**
 * Delete multiple images by IDs
 * Body: { ids: ['id1', 'id2', ...] }
 */
router.post('/bulk-delete', (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'Please provide an array of image IDs' });
    }

    const deleted = [];
    const notFound = [];

    ids.forEach(id => {
      const index = db.images.findIndex(img => img.id === id);
      if (index !== -1) {
        const [img] = db.images.splice(index, 1);
        deleted.push(img);

        // Try to delete actual file
        const filePath = path.join(__dirname, '..', 'uploads', img.filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } else {
        notFound.push(id);
      }
    });

    saveDB(db);

    res.json({
      message: `${deleted.length} image(s) deleted`,
      deleted: deleted.length,
      notFound: notFound.length
    });
  } catch (err) {
    res.status(500).json({ error: 'Bulk delete failed', message: err.message });
  }
});

module.exports = router;
