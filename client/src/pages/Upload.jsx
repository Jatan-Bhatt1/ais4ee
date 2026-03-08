/**
 * Upload Page
 * 
 * Image upload interface with:
 * - Drag-and-drop zone
 * - File browser fallback
 * - Category selector
 * - Tag input
 * - Upload progress bar per file
 * - Batch upload support
 */

import { useState, useRef, useEffect } from 'react';
import {
  HiCloudUpload, HiX, HiPhotograph, HiCheck, HiDocumentAdd
} from 'react-icons/hi';
import { getCategories, uploadImages } from '../services/api';
import { useToast } from '../components/Toast';

/**
 * Format file size to human-readable string
 */
const formatSize = (bytes) => {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
};

const Upload = () => {
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [files, setFiles] = useState([]);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const fileInputRef = useRef(null);
  const { addToast } = useToast();

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await getCategories();
      setCategories(res.data.categories);
      if (res.data.categories.length > 0) {
        setSelectedCategoryId(res.data.categories[0].id);
      }
    } catch (err) {
      addToast('Failed to load categories', 'error');
    }
  };

  // ─── File Handling ──────────────────────────────────────────────────────── 
  const handleFiles = (fileList) => {
    const newFiles = Array.from(fileList).filter(f => {
      // Filter for image types
      const ext = f.name.split('.').pop().toLowerCase();
      return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'tiff', 'dcm', 'dicom'].includes(ext);
    });
    setFiles(prev => [...prev, ...newFiles]);
    setUploadComplete(false);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  // ─── Drag & Drop ───────────────────────────────────────────────────────── 
  const handleDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setDragOver(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
  };

  // ─── Tag Input ──────────────────────────────────────────────────────────── 
  const handleTagKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim().replace(',', '');
      if (newTag && !tags.includes(newTag)) {
        setTags(prev => [...prev, newTag]);
      }
      setTagInput('');
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags(prev => prev.slice(0, -1));
    }
  };

  const removeTag = (index) => {
    setTags(prev => prev.filter((_, i) => i !== index));
  };

  // ─── Upload ─────────────────────────────────────────────────────────────── 
  const handleUpload = async () => {
    if (files.length === 0) {
      addToast('Please select files to upload', 'warning');
      return;
    }
    if (!selectedCategoryId) {
      addToast('Please select a category', 'warning');
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);

      const formData = new FormData();
      files.forEach(f => formData.append('files', f));
      formData.append('categoryId', selectedCategoryId);
      formData.append('tags', tags.join(','));

      await uploadImages(formData, (progress) => {
        setUploadProgress(progress);
      });

      setUploadComplete(true);
      addToast(`${files.length} image(s) uploaded successfully!`, 'success');

      // Reset form
      setFiles([]);
      setTags([]);
      setUploadProgress(0);
    } catch (err) {
      addToast(`Upload failed: ${err.response?.data?.error || err.message}`, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>Upload Images</h2>
          <p>Add new X-ray images to your dataset</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '24px' }}>
        {/* Main Upload Area */}
        <div>
          {/* Drag-and-Drop Zone */}
          <div
            className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="upload-zone-icon">
              <HiCloudUpload />
            </div>
            <h3>
              {dragOver ? 'Drop your files here' : 'Drag & drop images here'}
            </h3>
            <p>
              or <span className="browse-link">browse files</span> from your computer.
              <br />
              Supports: JPG, PNG, WEBP, TIFF, DICOM (max 50MB each)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.dcm,.dicom"
              style={{ display: 'none' }}
              onChange={e => handleFiles(e.target.files)}
            />
          </div>

          {/* File Queue */}
          {files.length > 0 && (
            <div className="upload-progress" style={{ marginTop: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600 }}>
                  Selected Files ({files.length})
                </h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setFiles([])}>
                  Clear All
                </button>
              </div>

              {files.map((file, i) => (
                <div key={i} className="upload-file-item">
                  <div className="upload-file-icon">
                    <HiPhotograph />
                  </div>
                  <div className="upload-file-info">
                    <div className="upload-file-name">{file.name}</div>
                    <div className="upload-file-size">{formatSize(file.size)}</div>
                    {uploading && (
                      <div className="progress-bar">
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  {!uploading && (
                    <button
                      className="btn btn-ghost btn-icon"
                      onClick={() => removeFile(i)}
                    >
                      <HiX />
                    </button>
                  )}
                  {uploadComplete && (
                    <HiCheck style={{ color: 'var(--success)', fontSize: '20px' }} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upload Settings Sidebar */}
        <div>
          <div className="card">
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '20px' }}>
              Upload Settings
            </h3>

            {/* Category Selection */}
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="select"
                style={{ width: '100%' }}
                value={selectedCategoryId}
                onChange={e => setSelectedCategoryId(e.target.value)}
              >
                <option value="">Select a category...</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.imageCount} images)
                  </option>
                ))}
              </select>
            </div>

            {/* Tags Input */}
            <div className="form-group">
              <label className="form-label">Tags</label>
              <div className="tag-input-wrapper">
                {tags.map((tag, i) => (
                  <span key={i} className="tag tag-primary">
                    {tag}
                    <span className="tag-remove" onClick={() => removeTag(i)}>×</span>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder={tags.length ? '' : 'Type and press Enter...'}
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                />
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                Press Enter or comma to add a tag
              </span>
            </div>

            {/* Upload Button */}
            <button
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
            >
              {uploading ? (
                <>Uploading... {uploadProgress}%</>
              ) : (
                <><HiCloudUpload /> Upload {files.length > 0 ? `${files.length} File${files.length > 1 ? 's' : ''}` : 'Images'}</>
              )}
            </button>
          </div>

          {/* Upload Tips */}
          <div className="card" style={{ marginTop: '16px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', color: 'var(--text-secondary)' }}>
              💡 Upload Tips
            </h3>
            <ul style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.8' }}>
              <li>• Select a category before uploading</li>
              <li>• You can upload up to 20 files at once</li>
              <li>• Maximum file size is 50MB per image</li>
              <li>• Supported: JPG, PNG, WEBP, TIFF, DICOM</li>
              <li>• Add tags for easier searching later</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;
