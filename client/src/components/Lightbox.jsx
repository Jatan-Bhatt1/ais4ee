/**
 * Lightbox Component
 * 
 * Full-screen image preview modal with metadata sidebar.
 * Shows filename, category, tags, size, date, and dimensions.
 */

import { HiX, HiPhotograph } from 'react-icons/hi';

/**
 * Format file size to human-readable string
 */
const formatSize = (bytes) => {
  if (!bytes) return 'N/A';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
};

/**
 * Format date string to readable format
 */
const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const Lightbox = ({ image, onClose }) => {
  if (!image) return null;

  const hasRealImage = image.filepath && !image.filepath.includes('.dcm');
  const imageUrl = hasRealImage ? `http://localhost:5000${image.filepath}` : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="lightbox" onClick={e => e.stopPropagation()}>
        {/* Close button */}
        <button className="lightbox-close" onClick={onClose}>
          <HiX />
        </button>

        {/* Image Preview */}
        <div className="lightbox-image">
          {imageUrl ? (
            <img src={imageUrl} alt={image.originalName} />
          ) : (
            <div className="lightbox-placeholder">
              <HiPhotograph />
              <span style={{ fontSize: '14px' }}>{image.originalName}</span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Preview not available for this file type
              </span>
            </div>
          )}
        </div>

        {/* Metadata Sidebar */}
        <div className="lightbox-sidebar">
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '24px', color: 'var(--text-primary)' }}>
            Image Details
          </h3>

          <div className="lightbox-meta-group">
            <div className="lightbox-meta-label">Filename</div>
            <div className="lightbox-meta-value">{image.originalName}</div>
          </div>

          <div className="lightbox-meta-group">
            <div className="lightbox-meta-label">Category</div>
            <div className="lightbox-meta-value">
              <span
                className="tag tag-primary"
                style={{ display: 'inline-flex' }}
              >
                {image.categoryName}
              </span>
            </div>
          </div>

          <div className="lightbox-meta-group">
            <div className="lightbox-meta-label">Tags</div>
            <div className="lightbox-meta-value" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {image.tags && image.tags.length > 0 ? (
                image.tags.map((tag, i) => (
                  <span key={i} className="tag">{tag}</span>
                ))
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>No tags</span>
              )}
            </div>
          </div>

          <div className="lightbox-meta-group">
            <div className="lightbox-meta-label">File Size</div>
            <div className="lightbox-meta-value">{formatSize(image.size)}</div>
          </div>

          <div className="lightbox-meta-group">
            <div className="lightbox-meta-label">MIME Type</div>
            <div className="lightbox-meta-value">{image.mimetype || 'N/A'}</div>
          </div>

          {image.width > 0 && image.height > 0 && (
            <div className="lightbox-meta-group">
              <div className="lightbox-meta-label">Dimensions</div>
              <div className="lightbox-meta-value">{image.width} × {image.height} px</div>
            </div>
          )}

          <div className="lightbox-meta-group">
            <div className="lightbox-meta-label">Uploaded</div>
            <div className="lightbox-meta-value">{formatDate(image.uploadedAt)}</div>
          </div>

          <div className="lightbox-meta-group">
            <div className="lightbox-meta-label">Image ID</div>
            <div className="lightbox-meta-value" style={{ fontSize: '12px', fontFamily: 'monospace' }}>
              {image.id}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Lightbox;
