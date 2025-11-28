
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getSeries, getLogo } from '../services/storage';
import { Series } from '../types';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [logo, setLogo] = useState<string | null>(null);

  useEffect(() => {
    // Load data on mount and update when location changes (handles updates from admin page redirects)
    setSeriesList(getSeries());
    setLogo(getLogo());
  }, [location.pathname]); 

  const isActive = (path: string) => location.pathname === path;

  // Helper to scroll to section on home
  const scrollToSeries = (seriesName: string) => {
    const elementId = `series-${seriesName.replace(/\s+/g, '-').toLowerCase()}`;
    // We navigate to /?section=... logic is handled in Home, 
    // or if we are already on Home we can just scroll.
    if (location.pathname === '/') {
        document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center">
              {logo ? (
                <img src={logo} alt="Site Logo" className="h-8 w-auto object-contain" />
              ) : (
                <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  LuxeShowcase
                </span>
              )}
            </Link>
            
            {/* Desktop Series Links */}
            <div className="hidden md:flex ml-8 space-x-4">
              {seriesList.map(series => (
                <Link
                  key={series.id}
                  to={`/?section=series-${series.name.replace(/\s+/g, '-').toLowerCase()}`}
                  onClick={() => scrollToSeries(series.name)}
                  className="text-gray-500 hover:text-indigo-600 px-2 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  {series.name}
                </Link>
              ))}
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link
              to="/"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/') 
                  ? 'bg-indigo-50 text-indigo-700' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Home
            </Link>
            <Link
              to="/about"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/about') 
                  ? 'bg-indigo-50 text-indigo-700' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              About Us
            </Link>
            <Link
              to="/admin"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/admin') 
                  ? 'bg-indigo-50 text-indigo-700' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
      
      {/* Mobile Series Scroll (Simple) */}
      {seriesList.length > 0 && (
         <div className="md:hidden border-t border-gray-100 overflow-x-auto">
            <div className="flex px-4 py-2 space-x-4">
               {seriesList.map(series => (
                <Link
                  key={series.id}
                  to={`/?section=series-${series.name.replace(/\s+/g, '-').toLowerCase()}`}
                  className="whitespace-nowrap text-xs font-medium text-gray-500 hover:text-indigo-600"
                >
                  {series.name}
                </Link>
              ))}
            </div>
         </div>
      )}
    </nav>
  );
};
