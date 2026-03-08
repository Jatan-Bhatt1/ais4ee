/**
 * Sidebar Component
 * 
 * Navigation sidebar with links, category counts, and theme toggle.
 * Responsive: slides in/out on mobile.
 */

import { NavLink, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import {
  HiOutlineChartBar,
  HiOutlinePhotograph,
  HiOutlineCloudUpload,
  HiOutlineFolder,
  HiOutlineSun,
  HiOutlineMoon
} from 'react-icons/hi';
import { FaXRay } from 'react-icons/fa';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: HiOutlineChartBar },
  { path: '/gallery', label: 'Image Gallery', icon: HiOutlinePhotograph },
  { path: '/upload', label: 'Upload Images', icon: HiOutlineCloudUpload },
  { path: '/categories', label: 'Categories', icon: HiOutlineFolder },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      {/* Logo */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <FaXRay />
          </div>
          <div className="sidebar-logo-text">
            <h1>ai4see</h1>
            <span>Dataset Manager</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="sidebar-section-title">Main Menu</div>
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <span className="icon"><Icon /></span>
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {/* Theme Toggle */}
        <div className="sidebar-section-title" style={{ marginTop: '24px' }}>
          Preferences
        </div>
        <button className="sidebar-link" onClick={toggleTheme} style={{ width: '100%' }}>
          <span className="icon">
            {isDark ? <HiOutlineSun /> : <HiOutlineMoon />}
          </span>
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          <div
            className={`theme-toggle ${isDark ? '' : 'active'}`}
            style={{ marginLeft: 'auto' }}
          />
        </button>
      </nav>

      {/* Footer */}
      <div style={{
        padding: '16px 20px',
        borderTop: '1px solid var(--border)',
        fontSize: '11px',
        color: 'var(--text-muted)',
        textAlign: 'center'
      }}>
        © 2025 ai4see Private Limited
      </div>
    </aside>
  );
};

export default Sidebar;
