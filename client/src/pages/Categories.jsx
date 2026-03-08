/**
 * Categories Page
 * 
 * Category management interface:
 * - View all categories with image counts
 * - Create new category (modal)
 * - Inline rename
 * - Delete with confirmation
 * - Color picker for category color
 */

import { useState, useEffect } from 'react';
import {
  HiPlus, HiPencil, HiTrash, HiFolder, HiCheck, HiX, HiPhotograph
} from 'react-icons/hi';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../services/api';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';

const COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899',
  '#06B6D4', '#F97316', '#14B8A6', '#6366F1', '#D946EF', '#84CC16'
];

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const { addToast } = useToast();

  // New category form state
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newColor, setNewColor] = useState('#3B82F6');

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await getCategories();
      setCategories(res.data.categories);
    } catch (err) {
      addToast('Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  };

  // ─── Create Category ───────────────────────────────────────────────────── 
  const handleCreate = async () => {
    if (!newName.trim()) {
      addToast('Category name is required', 'warning');
      return;
    }

    try {
      const res = await createCategory({
        name: newName.trim(),
        description: newDesc.trim(),
        color: newColor
      });
      setCategories(prev => [...prev, res.data.category]);
      addToast(`Category "${newName}" created`, 'success');
      setNewName(''); setNewDesc(''); setNewColor('#3B82F6');
      setShowCreateModal(false);
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to create category', 'error');
    }
  };

  // ─── Rename Category ───────────────────────────────────────────────────── 
  const startEdit = (cat) => {
    setEditingId(cat.id);
    setEditName(cat.name);
  };

  const handleRename = async (id) => {
    if (!editName.trim()) {
      setEditingId(null);
      return;
    }

    try {
      const res = await updateCategory(id, { name: editName.trim() });
      setCategories(prev =>
        prev.map(c => c.id === id ? { ...c, ...res.data.category } : c)
      );
      addToast('Category renamed', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to rename category', 'error');
    }
    setEditingId(null);
  };

  // ─── Delete Category ───────────────────────────────────────────────────── 
  const handleDelete = async (cat) => {
    try {
      await deleteCategory(cat.id);
      setCategories(prev => prev.filter(c => c.id !== cat.id));
      addToast(`Category "${cat.name}" deleted`, 'success');
    } catch (err) {
      addToast('Failed to delete category', 'error');
    }
    setConfirmDelete(null);
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>Categories</h2>
          <p>Manage your X-ray image categories</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <HiPlus /> New Category
          </button>
        </div>
      </div>

      {/* Category Grid */}
      {loading ? (
        <div className="category-grid">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="skeleton skeleton-card" style={{ height: '160px' }} />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><HiFolder /></div>
          <h3>No Categories</h3>
          <p>Create your first category to start organizing images</p>
        </div>
      ) : (
        <div className="category-grid">
          {categories.map(cat => (
            <div key={cat.id} className="category-card">
              <div className="category-card-header">
                <div className="category-color-dot" style={{ background: cat.color }} />
                {editingId === cat.id ? (
                  <div style={{ display: 'flex', gap: '4px', flex: 1 }}>
                    <input
                      className="input"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleRename(cat.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      style={{ padding: '6px 10px', fontSize: '14px' }}
                    />
                    <button className="btn btn-ghost btn-icon" onClick={() => handleRename(cat.id)}>
                      <HiCheck style={{ color: 'var(--success)' }} />
                    </button>
                    <button className="btn btn-ghost btn-icon" onClick={() => setEditingId(null)}>
                      <HiX />
                    </button>
                  </div>
                ) : (
                  <span className="category-card-name">{cat.name}</span>
                )}
              </div>

              <p className="category-card-desc">
                {cat.description || 'No description'}
              </p>

              <div className="category-card-footer">
                <span className="category-image-count">
                  <HiPhotograph style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                  {cat.imageCount} image{cat.imageCount !== 1 ? 's' : ''}
                </span>
                <div className="category-card-actions">
                  <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => startEdit(cat)}
                    title="Rename"
                  >
                    <HiPencil />
                  </button>
                  <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => setConfirmDelete(cat)}
                    title="Delete"
                  >
                    <HiTrash style={{ color: 'var(--danger)' }} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Category Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create New Category</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCreateModal(false)}>
                <HiX />
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Category Name *</label>
                <input
                  className="input"
                  placeholder="e.g. Ultrasound"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  className="input"
                  placeholder="Brief description of this category..."
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => setNewColor(color)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: color,
                        border: newColor === color ? '3px solid var(--text-primary)' : '2px solid transparent',
                        cursor: 'pointer',
                        transition: 'transform 0.15s',
                        transform: newColor === color ? 'scale(1.15)' : 'scale(1)'
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                <HiPlus /> Create Category
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={!!confirmDelete}
        title="Delete Category"
        message={`Are you sure you want to delete "${confirmDelete?.name}"? All ${confirmDelete?.imageCount || 0} images in this category will also be removed.`}
        confirmText="Delete Category"
        onConfirm={() => handleDelete(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
};

export default Categories;
