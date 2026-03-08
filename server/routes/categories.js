/**
 * Category Routes
 * 
 * Handles category management endpoints:
 * - GET /api/categories — List all categories with image counts
 * - POST /api/categories — Create new category
 * - PUT /api/categories/:id — Rename category
 * - DELETE /api/categories/:id — Delete category and its images
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db, saveDB } = require('../data/database');

// ─── GET /api/categories ────────────────────────────────────────────────────

/**
 * List all categories with their image counts
 */
router.get('/', (req, res) => {
  try {
    const categoriesWithCounts = db.categories.map(cat => ({
      ...cat,
      imageCount: db.images.filter(img => img.categoryId === cat.id).length
    }));

    res.json({
      total: categoriesWithCounts.length,
      categories: categoriesWithCounts
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories', message: err.message });
  }
});

// ─── GET /api/categories/:id ────────────────────────────────────────────────

/**
 * Get single category by ID
 */
router.get('/:id', (req, res) => {
  const category = db.categories.find(c => c.id === req.params.id);
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  const imageCount = db.images.filter(img => img.categoryId === category.id).length;
  res.json({ ...category, imageCount });
});

// ─── POST /api/categories ───────────────────────────────────────────────────

/**
 * Create a new category
 * Body: { name: string, description?: string, color?: string }
 */
router.post('/', (req, res) => {
  try {
    const { name, description = '', color = '#6B7280' } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    // Check for duplicate name
    const exists = db.categories.find(
      c => c.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (exists) {
      return res.status(409).json({ error: 'A category with this name already exists' });
    }

    const newCategory = {
      id: uuidv4(),
      name: name.trim(),
      description: description.trim(),
      color,
      createdAt: new Date().toISOString()
    };

    db.categories.push(newCategory);
    saveDB(db);

    res.status(201).json({
      message: 'Category created',
      category: { ...newCategory, imageCount: 0 }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create category', message: err.message });
  }
});

// ─── PUT /api/categories/:id ────────────────────────────────────────────────

/**
 * Update/rename a category
 * Body: { name?: string, description?: string, color?: string }
 */
router.put('/:id', (req, res) => {
  try {
    const category = db.categories.find(c => c.id === req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const { name, description, color } = req.body;

    // Check for duplicate name (exclude current category)
    if (name && name.trim()) {
      const duplicate = db.categories.find(
        c => c.id !== req.params.id && c.name.toLowerCase() === name.trim().toLowerCase()
      );
      if (duplicate) {
        return res.status(409).json({ error: 'A category with this name already exists' });
      }
      // Update category name in all associated images
      const oldName = category.name;
      category.name = name.trim();
      db.images.forEach(img => {
        if (img.categoryId === category.id) {
          img.categoryName = category.name;
        }
      });
    }

    if (description !== undefined) category.description = description.trim();
    if (color) category.color = color;

    saveDB(db);

    const imageCount = db.images.filter(img => img.categoryId === category.id).length;
    res.json({
      message: 'Category updated',
      category: { ...category, imageCount }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update category', message: err.message });
  }
});

// ─── DELETE /api/categories/:id ─────────────────────────────────────────────

/**
 * Delete a category and all its associated images
 */
router.delete('/:id', (req, res) => {
  try {
    const index = db.categories.findIndex(c => c.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const [deleted] = db.categories.splice(index, 1);

    // Remove all images in this category
    const removedImages = db.images.filter(img => img.categoryId === deleted.id);
    db.images = db.images.filter(img => img.categoryId !== deleted.id);

    saveDB(db);

    res.json({
      message: 'Category deleted',
      category: deleted,
      imagesRemoved: removedImages.length
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete category', message: err.message });
  }
});

module.exports = router;
