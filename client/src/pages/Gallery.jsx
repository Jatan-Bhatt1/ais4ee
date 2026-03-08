/**
 * Gallery Page
 * 
 * Image gallery with:
 * - Grid/List view toggle
 * - Category filter tabs
 * - Search bar
 * - Sort (name, date, category, size)
 * - Bulk select & bulk delete
 * - Individual delete with confirmation
 * - Click to open lightbox
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  HiViewGrid, HiViewList, HiSearch, HiTrash, HiX,
  HiPhotograph, HiCheck, HiSortDescending, HiFilter
} from 'react-icons/hi';
import { getImages, getCategories, deleteImage, bulkDeleteImages } from '../services/api';
import { useToast } from '../components/Toast';
import Lightbox from '../components/Lightbox';
import ConfirmDialog from '../components/ConfirmDialog';

/**
 * Format file size to human-readable string
 */
const formatSize = (bytes) => {
  if (!bytes) return 'N/A';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
};

const Gallery = () => {
  // ─── State ──────────────────────────────────────────────────────────────── 
  const [images, setImages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [lightboxImage, setLightboxImage] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const { addToast } = useToast();

  // ─── Data Fetching ──────────────────────────────────────────────────────── 
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [imgRes, catRes] = await Promise.all([
        getImages({ sort: sortBy, order: sortOrder }),
        getCategories()
      ]);
      setImages(imgRes.data.images);
      setCategories(catRes.data.categories);
    } catch (err) {
      addToast('Failed to load gallery', 'error');
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortOrder]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ─── Filtered & Sorted Images (client-side for responsiveness) ──────────── 
  const filteredImages = useMemo(() => {
    let result = [...images];

    // Search filter
    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter(img =>
        img.originalName.toLowerCase().includes(term) ||
        img.categoryName.toLowerCase().includes(term) ||
        img.tags.some(t => t.toLowerCase().includes(term))
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter(img => img.categoryId === selectedCategory);
    }

    return result;
  }, [images, search, selectedCategory]);

  // ─── Selection Handlers ─────────────────────────────────────────────────── 
  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === filteredImages.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredImages.map(img => img.id)));
    }
  };

  const clearSelection = () => setSelectedIds(new Set());

  // ─── Delete Handlers ───────────────────────────────────────────────────── 
  const handleDeleteSingle = async (image) => {
    try {
      await deleteImage(image.id);
      setImages(prev => prev.filter(img => img.id !== image.id));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(image.id);
        return next;
      });
      addToast(`Deleted "${image.originalName}"`, 'success');
    } catch (err) {
      addToast('Failed to delete image', 'error');
    }
    setConfirmDelete(null);
  };

  const handleBulkDelete = async () => {
    try {
      const ids = Array.from(selectedIds);
      await bulkDeleteImages(ids);
      setImages(prev => prev.filter(img => !selectedIds.has(img.id)));
      addToast(`Deleted ${ids.length} image(s)`, 'success');
      setSelectedIds(new Set());
    } catch (err) {
      addToast('Failed to delete images', 'error');
    }
    setConfirmDelete(null);
  };

  // ─── Render Image Card (Grid View) ─────────────────────────────────────── 
  const renderGridCard = (image) => {
    const isSelected = selectedIds.has(image.id);
    const cat = categories.find(c => c.id === image.categoryId);
    const hasRealImage = image.filepath && !image.filepath.includes('.dcm');
    const imgUrl = hasRealImage ? `http://localhost:5000${image.filepath}` : null;

    return (
      <div
        key={image.id}
        className={`image-card ${isSelected ? 'selected' : ''}`}
        onClick={() => setLightboxImage(image)}
      >
        {/* Checkbox */}
        <div
          className="image-card-checkbox"
          onClick={(e) => { e.stopPropagation(); toggleSelect(image.id); }}
        >
          {isSelected && <HiCheck style={{ color: 'white', fontSize: '14px' }} />}
        </div>

        {/* Thumbnail */}
        <div className="image-card-thumbnail">
          {imgUrl ? (
            <img src={imgUrl} alt={image.originalName} loading="lazy" />
          ) : (
            <div className="image-card-placeholder">
              <HiPhotograph />
            </div>
          )}
          {/* Hover overlay */}
          <div className="image-card-overlay">
            <button
              className="btn btn-sm btn-danger"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmDelete({ type: 'single', image });
              }}
            >
              <HiTrash />
            </button>
          </div>
        </div>

        {/* Info */}
        <div className="image-card-info">
          <div className="image-card-name" title={image.originalName}>
            {image.originalName}
          </div>
          <div className="image-card-meta">
            <span
              className="image-card-category"
              style={{
                background: `${cat?.color || '#6b7280'}20`,
                color: cat?.color || '#6b7280'
              }}
            >
              {image.categoryName}
            </span>
            <span className="image-card-size">{formatSize(image.size)}</span>
          </div>
        </div>
      </div>
    );
  };

  // ─── Render Image Row (List View) ──────────────────────────────────────── 
  const renderListItem = (image) => {
    const isSelected = selectedIds.has(image.id);
    const cat = categories.find(c => c.id === image.categoryId);

    return (
      <div
        key={image.id}
        className={`image-list-item ${isSelected ? 'selected' : ''}`}
        onClick={() => setLightboxImage(image)}
      >
        {/* Checkbox */}
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => { e.stopPropagation(); toggleSelect(image.id); }}
          onClick={(e) => e.stopPropagation()}
          style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
        />

        {/* Thumbnail */}
        <div className="image-list-thumb">
          <HiPhotograph style={{ fontSize: '24px', color: 'var(--text-muted)' }} />
        </div>

        {/* Details */}
        <div className="image-list-details">
          <div className="image-list-name">{image.originalName}</div>
          <div className="image-list-sub">
            {image.tags.join(', ')} • {formatSize(image.size)} • {new Date(image.uploadedAt).toLocaleDateString()}
          </div>
        </div>

        {/* Category badge */}
        <span
          className="tag"
          style={{
            background: `${cat?.color || '#6b7280'}20`,
            color: cat?.color || '#6b7280',
            borderColor: `${cat?.color || '#6b7280'}40`
          }}
        >
          {image.categoryName}
        </span>

        {/* Actions */}
        <div className="image-list-actions">
          <button
            className="btn btn-ghost btn-icon"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmDelete({ type: 'single', image });
            }}
            title="Delete"
          >
            <HiTrash style={{ color: 'var(--danger)' }} />
          </button>
        </div>
      </div>
    );
  };

  // ─── Render ─────────────────────────────────────────────────────────────── 
  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>Image Gallery</h2>
          <p>{filteredImages.length} of {images.length} images</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          {/* Search */}
          <div className="input-group search-input">
            <HiSearch className="input-icon" />
            <input
              className="input"
              placeholder="Search by name, category, or tag..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Category Filter */}
          <select
            className="select"
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({cat.imageCount})
              </option>
            ))}
          </select>

          {/* Sort */}
          <select
            className="select"
            value={`${sortBy}-${sortOrder}`}
            onChange={e => {
              const [s, o] = e.target.value.split('-');
              setSortBy(s);
              setSortOrder(o);
            }}
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="name-asc">Name A-Z</option>
            <option value="name-desc">Name Z-A</option>
            <option value="size-desc">Largest First</option>
            <option value="size-asc">Smallest First</option>
          </select>
        </div>

        <div className="toolbar-right">
          {/* Select All */}
          {filteredImages.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={selectAll}>
              {selectedIds.size === filteredImages.length ? 'Deselect All' : 'Select All'}
            </button>
          )}

          {/* View Toggle */}
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid view"
            >
              <HiViewGrid />
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List view"
            >
              <HiViewList />
            </button>
          </div>
        </div>
      </div>

      {/* Image Display */}
      {loading ? (
        <div className={viewMode === 'grid' ? 'image-grid' : 'image-list'}>
          {[...Array(8)].map((_, i) => (
            <div key={i} className="skeleton skeleton-card" style={{ height: viewMode === 'grid' ? '260px' : '64px' }} />
          ))}
        </div>
      ) : filteredImages.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><HiPhotograph /></div>
          <h3>No Images Found</h3>
          <p>
            {search || selectedCategory !== 'all'
              ? 'Try adjusting your filters or search query'
              : 'Upload some images to get started'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="image-grid">
          {filteredImages.map(renderGridCard)}
        </div>
      ) : (
        <div className="image-list">
          {filteredImages.map(renderListItem)}
        </div>
      )}

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="bulk-bar">
          <div className="bulk-bar-info">
            <span className="bulk-bar-count">{selectedIds.size}</span>
            <span>image{selectedIds.size > 1 ? 's' : ''} selected</span>
          </div>
          <div className="bulk-bar-actions">
            <button className="btn btn-ghost btn-sm" onClick={clearSelection}>
              <HiX /> Clear
            </button>
            <button
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmDelete({ type: 'bulk' })}
            >
              <HiTrash /> Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxImage && (
        <Lightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
      )}

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={!!confirmDelete}
        title={confirmDelete?.type === 'bulk' ? 'Delete Selected Images' : 'Delete Image'}
        message={
          confirmDelete?.type === 'bulk'
            ? `Are you sure you want to delete ${selectedIds.size} selected image(s)? This action cannot be undone.`
            : `Are you sure you want to delete "${confirmDelete?.image?.originalName}"?`
        }
        confirmText={confirmDelete?.type === 'bulk' ? `Delete ${selectedIds.size} Images` : 'Delete'}
        onConfirm={() => {
          if (confirmDelete?.type === 'bulk') {
            handleBulkDelete();
          } else {
            handleDeleteSingle(confirmDelete.image);
          }
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
};

export default Gallery;
