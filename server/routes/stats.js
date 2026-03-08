/**
 * Statistics Routes
 * 
 * Handles statistics and export endpoints:
 * - GET /api/stats — Dashboard statistics
 * - GET /api/stats/export — Export stats as CSV or PDF
 */

const express = require('express');
const router = express.Router();
const { db } = require('../data/database');

// ─── GET /api/stats ─────────────────────────────────────────────────────────

/**
 * Get dashboard statistics
 * Returns total images, category distribution, recent uploads, storage info
 */
router.get('/', (req, res) => {
  try {
    const totalImages = db.images.length;
    const totalCategories = db.categories.length;

    // Per-category breakdown
    const categoryDistribution = db.categories.map(cat => {
      const catImages = db.images.filter(img => img.categoryId === cat.id);
      const totalSize = catImages.reduce((sum, img) => sum + img.size, 0);
      return {
        id: cat.id,
        name: cat.name,
        color: cat.color,
        count: catImages.length,
        totalSize,
        percentage: totalImages > 0 ? ((catImages.length / totalImages) * 100).toFixed(1) : 0
      };
    });

    // Recently added images (last 10)
    const recentImages = [...db.images]
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
      .slice(0, 10);

    // Total storage used
    const totalStorage = db.images.reduce((sum, img) => sum + img.size, 0);

    // Upload activity for the last 7 days
    const now = new Date();
    const uploadActivity = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const count = db.images.filter(img =>
        img.uploadedAt.startsWith(dateStr)
      ).length;
      uploadActivity.push({
        date: dateStr,
        label: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        count
      });
    }

    // Tag frequency
    const tagCounts = {};
    db.images.forEach(img => {
      img.tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }));

    res.json({
      totalImages,
      totalCategories,
      totalStorage,
      categoryDistribution,
      recentImages,
      uploadActivity,
      topTags
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch statistics', message: err.message });
  }
});

// ─── GET /api/stats/export ──────────────────────────────────────────────────

/**
 * Export statistics as CSV
 * Query: ?format=csv (default)
 */
router.get('/export', (req, res) => {
  try {
    const { format = 'csv' } = req.query;

    // Build export data
    const exportData = db.categories.map(cat => {
      const catImages = db.images.filter(img => img.categoryId === cat.id);
      const totalSize = catImages.reduce((sum, img) => sum + img.size, 0);
      return {
        'Category': cat.name,
        'Description': cat.description,
        'Image Count': catImages.length,
        'Total Size (MB)': (totalSize / (1024 * 1024)).toFixed(2),
        'Percentage': db.images.length > 0
          ? ((catImages.length / db.images.length) * 100).toFixed(1) + '%'
          : '0%',
        'Created At': cat.createdAt
      };
    });

    if (format === 'csv') {
      // Generate CSV manually to avoid dependency issues
      if (exportData.length === 0) {
        return res.status(200).send('No data to export');
      }

      const headers = Object.keys(exportData[0]);
      const csvRows = [
        headers.join(','),
        ...exportData.map(row =>
          headers.map(h => {
            const val = String(row[h] || '');
            // Escape commas and quotes in CSV
            return val.includes(',') || val.includes('"')
              ? `"${val.replace(/"/g, '""')}"`
              : val;
          }).join(',')
        )
      ];

      const csvContent = csvRows.join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=xray_dataset_stats.csv');
      return res.send(csvContent);
    }

    // For PDF, return JSON data (PDF generation happens on frontend with jsPDF)
    res.json({
      title: 'Medical X-Ray Dataset Statistics Report',
      generatedAt: new Date().toISOString(),
      summary: {
        totalImages: db.images.length,
        totalCategories: db.categories.length,
        totalStorage: db.images.reduce((sum, img) => sum + img.size, 0)
      },
      data: exportData
    });
  } catch (err) {
    res.status(500).json({ error: 'Export failed', message: err.message });
  }
});

module.exports = router;
