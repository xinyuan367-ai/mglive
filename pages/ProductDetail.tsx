import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Product } from '../types';
import { getProductById } from '../services/storage';

export const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    if (id) {
      const found = getProductById(id);
      if (found) {
        setProduct(found);
      } else {
        navigate('/'); // Redirect if not found
      }
    }
  }, [id, navigate]);

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Ensure we display up to 6 image slots, even if some are empty (though store usually has data)
  const displayImages = product.images.length > 0 ? product.images : ['https://picsum.photos/600/600'];

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex mb-8 text-sm text-gray-500">
          <Link to="/" className="hover:text-gray-900">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-900 font-medium truncate">{product.name}</span>
        </nav>

        <div className="lg:grid lg:grid-cols-2 lg:gap-x-12 lg:items-start">
          {/* Image Gallery */}
          <div className="flex flex-col-reverse">
            {/* Thumbnail Grid */}
            <div className="hidden mt-6 w-full max-w-2xl mx-auto sm:block lg:max-w-none">
              <div className="grid grid-cols-6 gap-4">
                {displayImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative h-20 bg-white rounded-md flex items-center justify-center text-sm font-medium uppercase cursor-pointer hover:bg-gray-50 focus:outline-none focus:ring focus:ring-offset-4 focus:ring-opacity-50 ${
                      activeImageIndex === idx ? 'ring-2 ring-indigo-500 ring-offset-2' : 'ring-1 ring-gray-200'
                    }`}
                  >
                    <span className="absolute inset-0 rounded-md overflow-hidden">
                      <img src={img} alt="" className="w-full h-full object-cover center" />
                    </span>
                    {/* Overlay for inactive */}
                    <span className={`absolute inset-0 rounded-md ring-2 ring-transparent pointer-events-none ${activeImageIndex === idx ? '' : 'bg-black/10'}`} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            {/* Main Image */}
            <div className="w-full aspect-w-1 aspect-h-1 rounded-2xl overflow-hidden shadow-lg border border-gray-100">
              <img
                src={displayImages[activeImageIndex]}
                alt={product.name}
                className="w-full h-full object-center object-cover"
              />
            </div>
          </div>

          {/* Product Info */}
          <div className="mt-10 px-4 sm:px-0 sm:mt-16 lg:mt-0">
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">{product.name}</h1>
            
            <div className="mt-3">
              <h2 className="sr-only">Product information</h2>
              <p className="text-3xl text-indigo-600 font-light">${product.price.toLocaleString()}</p>
            </div>

            <div className="mt-6">
              <h3 className="sr-only">Description</h3>
              <div className="text-base text-gray-700 space-y-4">
                <p>{product.shortDescription}</p>
              </div>
            </div>

            <div className="mt-8 flex">
               <button
                type="button"
                className="max-w-xs flex-1 bg-indigo-600 border border-transparent rounded-md py-3 px-8 flex items-center justify-center text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:w-full transition-all shadow-md hover:shadow-lg"
                onClick={() => alert("Added to cart (Demo Only)")}
              >
                Add to bag
              </button>
              <button
                type="button"
                className="ml-4 py-3 px-3 rounded-md flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-500"
              >
                <svg className="h-6 w-6 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span className="sr-only">Add to favorites</span>
              </button>
            </div>
          </div>
        </div>

        {/* Detailed Description Section */}
        <div className="mt-16 border-t border-gray-200 pt-10">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Product Details</h3>
          <div className="space-y-8 max-w-4xl mx-auto">
            {product.details && product.details.map((block) => (
              <div key={block.id}>
                {block.type === 'text' ? (
                  <div 
                    className="prose prose-indigo prose-lg text-gray-500 max-w-none"
                    dangerouslySetInnerHTML={{ __html: block.content }}
                  />
                ) : (
                  <div className="rounded-lg overflow-hidden shadow-sm">
                    <img 
                      src={block.content} 
                      alt="Product detail" 
                      className="w-full h-auto object-cover max-h-[600px]" 
                    />
                  </div>
                )}
              </div>
            ))}
            {(!product.details || product.details.length === 0) && (
              <p className="text-gray-400 italic">No additional details available.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
