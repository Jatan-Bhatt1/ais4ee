/**
 * API Service Module
 * 
 * Centralized Axios instance and API call functions
 * for communicating with the backend server.
 */

import axios from 'axios';

// Base API instance
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// ─── Image API ───────────────────────────────────────────────────────────────

/**
 * Fetch all images with optional filters
 * @param {Object} params - Query params { search, category, categoryId, sort, order, tag }
 */
export const getImages = (params = {}) => api.get('/images', { params });

/**
 * Get single image by ID
 */
export const getImage = (id) => api.get(`/images/${id}`);

/**
 * Upload image(s)
 * @param {FormData} formData - Contains files, categoryId, tags
 * @param {Function} onProgress - Upload progress callback
 */
export const uploadImages = (formData, onProgress) =>
  api.post('/images', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) {
        onProgress(Math.round((e.loaded * 100) / e.total));
      }
    }
  });

/**
 * Delete a single image
 */
export const deleteImage = (id) => api.delete(`/images/${id}`);

/**
 * Bulk delete images
 * @param {string[]} ids - Array of image IDs to delete
 */
export const bulkDeleteImages = (ids) => api.post('/images/bulk-delete', { ids });

// ─── Category API ────────────────────────────────────────────────────────────

/** Fetch all categories with image counts */
export const getCategories = () => api.get('/categories');

/** Get single category */
export const getCategory = (id) => api.get(`/categories/${id}`);

/** Create new category */
export const createCategory = (data) => api.post('/categories', data);

/** Update/rename category */
export const updateCategory = (id, data) => api.put(`/categories/${id}`, data);

/** Delete category */
export const deleteCategory = (id) => api.delete(`/categories/${id}`);

// ─── Stats API ───────────────────────────────────────────────────────────────

/** Fetch dashboard statistics */
export const getStats = () => api.get('/stats');

/** Export stats as CSV (returns blob) */
export const exportCSV = () =>
  api.get('/stats/export?format=csv', { responseType: 'blob' });

/** Export stats as JSON (for PDF generation on client) */
export const exportPDFData = () => api.get('/stats/export?format=pdf');

export default api;
