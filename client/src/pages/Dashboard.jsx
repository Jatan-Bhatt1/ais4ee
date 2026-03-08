/**
 * Dashboard Page
 * 
 * Statistics dashboard showing:
 * - Summary cards (total images, categories, storage, recent)
 * - Bar chart of category distribution
 * - Pie/donut chart of category distribution
 * - Recent uploads table
 * - Export buttons (CSV/PDF)
 */

import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  HiPhotograph, HiFolder, HiDatabase, HiClock,
  HiDownload, HiDocumentText
} from 'react-icons/hi';
import { getStats, exportCSV } from '../services/api';
import { useToast } from '../components/Toast';
import { jsPDF } from 'jspdf';

/**
 * Format bytes to human readable
 */
const formatSize = (bytes) => {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await getStats();
      setStats(res.data);
    } catch (err) {
      addToast('Failed to load statistics', 'error');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Export statistics as CSV file download
   */
  const handleExportCSV = async () => {
    try {
      const res = await exportCSV();
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'xray_dataset_stats.csv';
      link.click();
      window.URL.revokeObjectURL(url);
      addToast('CSV exported successfully', 'success');
    } catch (err) {
      addToast('Failed to export CSV', 'error');
    }
  };

  /**
   * Export statistics as PDF using jsPDF
   */
  const handleExportPDF = () => {
    try {
      if (!stats) return;
      const doc = new jsPDF();

      // Title
      doc.setFontSize(20);
      doc.setTextColor(13, 148, 136);
      doc.text('Medical X-Ray Dataset Report', 20, 25);

      // Subtitle
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 20, 33);

      // Divider
      doc.setDrawColor(13, 148, 136);
      doc.setLineWidth(0.5);
      doc.line(20, 37, 190, 37);

      // Summary
      doc.setFontSize(14);
      doc.setTextColor(30, 30, 30);
      doc.text('Summary', 20, 47);

      doc.setFontSize(11);
      doc.setTextColor(60, 60, 60);
      doc.text(`Total Images: ${stats.totalImages}`, 20, 56);
      doc.text(`Total Categories: ${stats.totalCategories}`, 20, 63);
      doc.text(`Total Storage: ${formatSize(stats.totalStorage)}`, 20, 70);

      // Category breakdown
      doc.setFontSize(14);
      doc.setTextColor(30, 30, 30);
      doc.text('Category Distribution', 20, 85);

      // Table header
      let y = 95;
      doc.setFontSize(10);
      doc.setFillColor(240, 240, 240);
      doc.rect(20, y - 5, 170, 10, 'F');
      doc.setTextColor(60, 60, 60);
      doc.setFont(undefined, 'bold');
      doc.text('Category', 22, y + 1);
      doc.text('Images', 100, y + 1);
      doc.text('Percentage', 130, y + 1);
      doc.text('Size', 165, y + 1);

      // Table body
      doc.setFont(undefined, 'normal');
      stats.categoryDistribution.forEach((cat, i) => {
        y += 12;
        if (i % 2 === 0) {
          doc.setFillColor(248, 248, 248);
          doc.rect(20, y - 5, 170, 10, 'F');
        }
        doc.setTextColor(30, 30, 30);
        doc.text(cat.name, 22, y + 1);
        doc.text(`${cat.count}`, 100, y + 1);
        doc.text(`${cat.percentage}%`, 130, y + 1);
        doc.text(formatSize(cat.totalSize), 165, y + 1);
      });

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text('ai4see Private Limited — Medical X-Ray Dataset Manager', 20, 285);

      doc.save('xray_dataset_report.pdf');
      addToast('PDF report exported successfully', 'success');
    } catch (err) {
      addToast('Failed to generate PDF', 'error');
    }
  };

  if (loading) {
    return (
      <div className="animate-fade-in">
        <div className="page-header">
          <div><h2>Dashboard</h2></div>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton skeleton-card" style={{ height: '100px' }} />
          ))}
        </div>
        <div className="charts-grid">
          <div className="skeleton skeleton-card" style={{ height: '300px' }} />
          <div className="skeleton skeleton-card" style={{ height: '300px' }} />
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const summaryCards = [
    {
      label: 'Total Images',
      value: stats.totalImages,
      icon: HiPhotograph,
      color: '#14b8a6',
      bg: 'rgba(20, 184, 166, 0.12)'
    },
    {
      label: 'Categories',
      value: stats.totalCategories,
      icon: HiFolder,
      color: '#6366f1',
      bg: 'rgba(99, 102, 241, 0.12)'
    },
    {
      label: 'Total Storage',
      value: formatSize(stats.totalStorage),
      icon: HiDatabase,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.12)'
    },
    {
      label: 'Recent Uploads',
      value: stats.recentImages.length,
      icon: HiClock,
      color: '#ec4899',
      bg: 'rgba(236, 72, 153, 0.12)'
    }
  ];

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '10px 14px',
        boxShadow: 'var(--shadow-md)'
      }}>
        <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{label}</p>
        <p style={{ fontSize: '12px', color: 'var(--primary)' }}>{payload[0].value} images</p>
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p>Overview of your medical X-ray dataset</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleExportCSV}>
            <HiDownload /> Export CSV
          </button>
          <button className="btn btn-primary" onClick={handleExportPDF}>
            <HiDocumentText /> Export PDF
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="stats-grid">
        {summaryCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="stat-card" style={{ '--stat-color': card.color }}>
              <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
                <Icon />
              </div>
              <div className="stat-info">
                <div className="stat-value">{card.value}</div>
                <div className="stat-label">{card.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Bar Chart */}
        <div className="chart-card">
          <h3>Category Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats.categoryDistribution} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                tickLine={{ stroke: 'var(--border)' }}
                axisLine={{ stroke: 'var(--border)' }}
              />
              <YAxis
                tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                tickLine={{ stroke: 'var(--border)' }}
                axisLine={{ stroke: 'var(--border)' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {stats.categoryDistribution.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie/Donut Chart */}
        <div className="chart-card">
          <h3>Category Share</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stats.categoryDistribution}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="count"
                nameKey="name"
                label={({ name, percentage }) => `${name} (${percentage}%)`}
                labelLine={{ stroke: 'var(--text-muted)' }}
              >
                {stats.categoryDistribution.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Tags */}
      {stats.topTags && stats.topTags.length > 0 && (
        <div className="card" style={{ marginBottom: '28px' }}>
          <div className="card-header">
            <h3>Popular Tags</h3>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {stats.topTags.map((t, i) => (
              <span key={i} className="tag tag-primary">
                {t.tag} <span style={{ opacity: 0.6 }}>({t.count})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent Uploads Table */}
      <div className="card">
        <div className="card-header">
          <h3>Recently Added Images</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="recent-table">
            <thead>
              <tr>
                <th>Filename</th>
                <th>Category</th>
                <th>Tags</th>
                <th>Size</th>
                <th>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentImages.map(img => (
                <tr key={img.id}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                    {img.originalName}
                  </td>
                  <td>
                    <span className="tag tag-primary">{img.categoryName}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {img.tags.slice(0, 2).map((t, i) => (
                        <span key={i} className="tag">{t}</span>
                      ))}
                    </div>
                  </td>
                  <td>{formatSize(img.size)}</td>
                  <td>{new Date(img.uploadedAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
