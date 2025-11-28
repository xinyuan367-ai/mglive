
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Product, Banner, Series } from '../types';
import { getProducts, getBanners, getSeries } from '../services/storage';

const ProductCard: React.FC<{ product: Product; isScrollItem?: boolean }> = ({ product, isScrollItem }) => (
  <Link
    to={`/product/${product.id}`}
    className={`group relative bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col h-full ${
      isScrollItem ? 'w-72 flex-none snap-start' : ''
    }`}
  >
    <div className="aspect-square w-full overflow-hidden bg-gray-200 group-hover:opacity-90 relative">
      {product.images[0] ? (
        <img
          src={product.images[0]}
          alt={product.name}
          className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400">
          No Image
        </div>
      )}
      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-bold text-gray-900 shadow-sm">
        ${product.price.toLocaleString()}
      </div>
    </div>
    <div className="p-4 flex-1 flex flex-col justify-between">
      <div>
        <h3 className="text-base font-bold text-gray-900 truncate">
          {product.name}
        </h3>
        <p className="mt-1 text-xs text-gray-500 line-clamp-2">
          {product.shortDescription}
        </p>
      </div>
      <div className="mt-3">
        <span className="text-indigo-600 text-xs font-medium hover:text-indigo-500 group-hover:underline decoration-indigo-500/30">
          View Details &rarr;
        </span>
      </div>
    </div>
  </Link>
);

const BannerCarousel: React.FC<{ banners: Banner[] }> = ({ banners }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length]);

  if (banners.length === 0) return null;

  return (
    <div className="max-w-[1500px] mx-auto h-[300px] relative overflow-hidden rounded-xl shadow-lg mb-12 group bg-gray-900">
      {banners.map((banner, idx) => (
        <div 
          key={banner.id} 
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${idx === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
        >
          {/* Changed to object-fill to stretch image to container size as requested */}
          <img src={banner.image} alt="Banner" className="w-full h-full object-fill" />
          <div className="absolute inset-0 bg-black/10"></div>
        </div>
      ))}
      
      {banners.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center space-x-2">
          {banners.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                idx === currentSlide ? 'bg-white w-6' : 'bg-white/50 hover:bg-white/80'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}

      {banners.length > 1 && (
        <>
          <button 
            onClick={() => setCurrentSlide(prev => (prev - 1 + banners.length) % banners.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/30 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/50"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button 
            onClick={() => setCurrentSlide(prev => (prev + 1) % banners.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/30 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/50"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </>
      )}
    </div>
  );
};

export const Home: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    setProducts(getProducts());
    setBanners(getBanners());
    setSeriesList(getSeries());
  }, []);

  // Handle auto-scroll to section
  useEffect(() => {
    const section = searchParams.get('section');
    if (section) {
      setTimeout(() => {
        const el = document.getElementById(section);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 300); // Slight delay for rendering
    }
  }, [searchParams, products]);

  // Group products by Series
  const groupedProducts = products.reduce((acc, product) => {
    const key = product.series || 'Uncategorized';
    if (!acc[key]) acc[key] = [];
    acc[key].push(product);
    return acc;
  }, {} as Record<string, Product[]>);

  // Determine display order: Defined Series first (in order), then others
  const availableGroups = Object.keys(groupedProducts);
  const sortedKeys: string[] = [];
  
  // 1. Add groups matching defined series in defined order
  seriesList.forEach(s => {
    if (availableGroups.includes(s.name)) {
      sortedKeys.push(s.name);
    }
  });

  // 2. Add remaining groups that are NOT in the series list (e.g. Uncategorized or deleted series)
  availableGroups.forEach(g => {
    if (!sortedKeys.includes(g)) {
      sortedKeys.push(g);
    }
  });

  const hasMultipleSeries = sortedKeys.length >= 2;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[90rem] mx-auto">
        
        {banners.length > 0 ? (
          <BannerCarousel banners={banners} />
        ) : (
          <div className="text-center mb-12">
            <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
              Curated Collection
            </h1>
            <p className="mt-4 text-xl text-gray-500">
              Discover our exclusive range of premium products.
            </p>
          </div>
        )}

        {products.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-100">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No products</h3>
            <div className="mt-6">
              <Link
                to="/admin"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Go to Admin
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {hasMultipleSeries ? (
              <div className="space-y-16">
                {sortedKeys.map((series) => {
                  const seriesProducts = groupedProducts[series];
                  const isScrollable = seriesProducts.length > 5;
                  const elementId = `series-${series.replace(/\s+/g, '-').toLowerCase()}`;

                  return (
                    <div key={series} id={elementId} className="space-y-6 scroll-mt-24">
                      <div className="flex items-center border-b border-gray-200 pb-2">
                        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">{series}</h2>
                        <span className="ml-3 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                          {seriesProducts.length}
                        </span>
                      </div>
                      
                      {isScrollable ? (
                        <div className="relative">
                          <div className="flex overflow-x-auto pb-6 gap-6 snap-x scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
                            {seriesProducts.map((product) => (
                              <ProductCard key={product.id} product={product} isScrollItem={true} />
                            ))}
                          </div>
                          <div className="absolute right-0 top-0 bottom-6 w-24 bg-gradient-to-l from-gray-50 to-transparent pointer-events-none hidden sm:block" />
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                          {seriesProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
