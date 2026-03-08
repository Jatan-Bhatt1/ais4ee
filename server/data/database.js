/**
 * In-Memory Database Module
 * 
 * Manages the application's data store with file-based persistence.
 * Auto-detects images from the uploads directory and seeds the database
 * with real X-ray image data from the Google Drive dataset.
 */

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, 'db.json');
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// ─── Dataset Categories (matching Google Drive structure) ────────────────────

const defaultCategories = [
  { id: uuidv4(), name: 'Arm', description: 'X-ray images of arm bones and joints', color: '#3B82F6', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Brain', description: 'CT and MRI brain scans', color: '#8B5CF6', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Chest', description: 'AP and lateral chest radiographs', color: '#EC4899', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Dental', description: 'Panoramic & bitewing dental radiographs', color: '#10B981', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Foot', description: 'X-ray images of foot and ankle', color: '#F59E0B', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Fracture', description: 'Bone fractures across various regions', color: '#EF4444', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Hand', description: 'X-ray images of hand and wrist bones', color: '#06B6D4', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Knee X-Ray', description: 'Knee joint radiographs', color: '#F97316', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Skull', description: 'Skull and cranial X-ray images', color: '#14B8A6', createdAt: '2025-01-15T08:00:00Z' },
  { id: uuidv4(), name: 'Spine X-Ray', description: 'Cervical, thoracic, and lumbar spine images', color: '#6366F1', createdAt: '2025-01-15T08:00:00Z' }
];

/**
 * Maps image filename prefixes to category names
 */
function detectCategory(filename) {
  const lower = filename.toLowerCase();
  if (lower.startsWith('arm_')) return 'Arm';
  if (lower.startsWith('brain_')) return 'Brain';
  if (lower.startsWith('chest_') || lower.startsWith('chest-')) return 'Chest';
  if (lower.startsWith('dental_')) return 'Dental';
  if (lower.startsWith('foot_')) return 'Foot';
  if (lower.startsWith('fracture_') || lower.startsWith('frac_')) return 'Fracture';
  if (lower.startsWith('hand_')) return 'Hand';
  if (lower.startsWith('knee') || lower.startsWith('knees_')) return 'Knee X-Ray';
  if (lower.startsWith('skull_')) return 'Skull';
  if (lower.startsWith('spine_')) return 'Spine X-Ray';
  // Fallback: try to detect from any part of name
  if (lower.includes('arm')) return 'Arm';
  if (lower.includes('brain')) return 'Brain';
  if (lower.includes('chest')) return 'Chest';
  if (lower.includes('dental')) return 'Dental';
  if (lower.includes('foot')) return 'Foot';
  if (lower.includes('fracture') || lower.includes('frac')) return 'Fracture';
  if (lower.includes('hand')) return 'Hand';
  if (lower.includes('knee')) return 'Knee X-Ray';
  if (lower.includes('skull')) return 'Skull';
  if (lower.includes('spine')) return 'Spine X-Ray';
  // Default category
  return 'Uncategorized';
}

/**
 * Generate tag suggestions based on filename
 */
function generateTags(filename, categoryName) {
  const tags = [];
  const lower = filename.toLowerCase();

  // Add category-related base tag
  tags.push(categoryName.toLowerCase());

  // Detect image type from filename
  if (lower.includes('normal')) tags.push('normal');
  if (lower.includes('fracture') || lower.includes('frac')) tags.push('fracture');
  if (lower.includes('ap') || lower.includes('_ap_')) tags.push('AP');
  if (lower.includes('pa') || lower.includes('_pa_')) tags.push('PA');
  if (lower.includes('lateral')) tags.push('lateral');
  if (lower.includes('ct')) tags.push('CT');
  if (lower.includes('mri')) tags.push('MRI');
  if (lower.includes('panoramic')) tags.push('panoramic');

  // Add X-ray tag for all
  tags.push('X-ray');

  return [...new Set(tags)]; // deduplicate
}

/**
 * Scan the uploads directory and create image entries for all files found
 */
function scanUploadsDirectory(categories) {
  const images = [];
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff', '.dcm'];

  if (!fs.existsSync(UPLOADS_DIR)) {
    console.log('📂 No uploads directory found, creating empty database');
    return images;
  }

  const files = fs.readdirSync(UPLOADS_DIR);
  const imageFiles = files.filter(f => {
    const ext = path.extname(f).toLowerCase();
    return imageExtensions.includes(ext) && !f.startsWith('.');
  });

  console.log(`📸 Found ${imageFiles.length} images in uploads directory`);

  imageFiles.forEach((filename, index) => {
    const filePath = path.join(UPLOADS_DIR, filename);
    const stats = fs.statSync(filePath);
    const categoryName = detectCategory(filename);
    const category = categories.find(c => c.name === categoryName);

    if (!category) return; // skip if no matching category

    const daysAgo = Math.floor(Math.random() * 14); // random recent date
    const uploadDate = new Date();
    uploadDate.setDate(uploadDate.getDate() - daysAgo);

    images.push({
      id: uuidv4(),
      filename: filename,
      originalName: filename,
      categoryId: category.id,
      categoryName: category.name,
      tags: generateTags(filename, categoryName),
      size: stats.size,
      mimetype: `image/${path.extname(filename).replace('.', '')}`,
      width: 512,
      height: 512,
      uploadedAt: uploadDate.toISOString(),
      filepath: `/uploads/${filename}`
    });
  });

  return images;
}

// ─── Database Operations ─────────────────────────────────────────────────────

/**
 * Load database from disk or create fresh with auto-detected images
 */
function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('⚠️  Could not load db.json, creating fresh database');
  }

  // Create fresh database by scanning uploads directory
  const categories = defaultCategories;
  const images = scanUploadsDirectory(categories);
  const db = { categories, images };
  saveDB(db);
  console.log(`✅ Database created: ${categories.length} categories, ${images.length} images`);
  return db;
}

/**
 * Save database to disk
 */
function saveDB(db) {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('❌ Failed to save database:', err.message);
  }
}

// Initialize database on module load
const db = loadDB();

module.exports = { db, saveDB, loadDB };
