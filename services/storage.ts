
import { Product, ProductInput, Banner, Series, DetailBlock } from '../types';

const STORAGE_KEY = 'luxe_products_db_v2';
const BANNER_STORAGE_KEY = 'luxe_banners_db';
const SERIES_STORAGE_KEY = 'luxe_series_db';
const LOGO_STORAGE_KEY = 'luxe_logo_db';
const ABOUT_STORAGE_KEY = 'luxe_about_us_db';

// Helper to generate ID
const generateId = (): string => Math.random().toString(36).substr(2, 9);

// --- Image Compression Helper ---
export const compressImage = (file: File, maxWidth = 800, quality = 0.7): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            reject(new Error("Could not get canvas context"));
            return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

// --- Exact Resize Helper (Stretches image to fit target dimensions) ---
export const resizeAndCompressImageExact = (file: File, targetWidth: number, targetHeight: number, quality = 0.8): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            reject(new Error("Could not get canvas context"));
            return;
        }
        // Draw exactly to dimensions (stretch)
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const fileToBase64 = (file: File): Promise<string> => {
    // Fallback if needed, but prefer compressImage
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
};

export const getProducts = (): Product[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load products", e);
    return [];
  }
};

export const getProductById = (id: string): Product | undefined => {
  const products = getProducts();
  return products.find(p => p.id === id);
};

export const saveProduct = (productInput: ProductInput): Product => {
  const products = getProducts();
  const newProduct: Product = {
    ...productInput,
    id: generateId(),
    createdAt: Date.now(),
  };
  
  // Prepend to list
  const updatedProducts = [newProduct, ...products];
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProducts));
  } catch (e) {
    console.error("Storage quota exceeded likely due to images", e);
    alert("Storage limit reached! We compressed the image, but your storage is full. Please delete some items.");
    throw e;
  }
  
  return newProduct;
};

export const updateProduct = (id: string, productInput: ProductInput): Product => {
  const products = getProducts();
  const index = products.findIndex(p => p.id === id);

  if (index === -1) {
    throw new Error("Product not found");
  }

  const updatedProduct: Product = {
    ...products[index],
    ...productInput,
    // Keep original id and createdAt
  };

  products[index] = updatedProduct;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch (e) {
    console.error("Storage quota exceeded", e);
    alert("Storage limit reached! Please delete some items.");
    throw e;
  }

  return updatedProduct;
};

export const deleteProduct = (id: string): void => {
  const products = getProducts();
  const updated = products.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

// --- Banner Storage ---

export const getBanners = (): Banner[] => {
  try {
    const stored = localStorage.getItem(BANNER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load banners", e);
    return [];
  }
};

export const saveBanners = (banners: Banner[]): void => {
  try {
    localStorage.setItem(BANNER_STORAGE_KEY, JSON.stringify(banners));
  } catch (e) {
    console.error("Storage quota exceeded", e);
    alert("Storage limit reached! Please delete some items.");
    throw e;
  }
};

// --- Series Storage ---

export const getSeries = (): Series[] => {
  try {
    const stored = localStorage.getItem(SERIES_STORAGE_KEY);
    // Sort by order
    return stored ? JSON.parse(stored).sort((a: Series, b: Series) => a.order - b.order) : [];
  } catch (e) {
    console.error("Failed to load series", e);
    return [];
  }
};

export const saveSeriesList = (series: Series[]): void => {
  try {
    localStorage.setItem(SERIES_STORAGE_KEY, JSON.stringify(series));
  } catch (e) {
    console.error("Failed to save series", e);
  }
};

export const addSeries = (name: string): Series => {
  const series = getSeries();
  const newSeries: Series = {
    id: generateId(),
    name,
    order: series.length
  };
  const updated = [...series, newSeries];
  saveSeriesList(updated);
  return newSeries;
};

export const deleteSeries = (id: string): void => {
  const series = getSeries();
  const updated = series.filter(s => s.id !== id);
  // Re-index order
  const reordered = updated.map((s, idx) => ({ ...s, order: idx }));
  saveSeriesList(reordered);
};

// --- Logo Storage ---

export const getLogo = (): string | null => {
  return localStorage.getItem(LOGO_STORAGE_KEY);
};

export const saveLogo = (logo: string): void => {
  try {
    localStorage.setItem(LOGO_STORAGE_KEY, logo);
  } catch (e) {
    console.error("Storage quota exceeded", e);
    alert("Storage limit reached! Logo is too large.");
  }
};

export const removeLogo = (): void => {
  localStorage.removeItem(LOGO_STORAGE_KEY);
};

// --- About Page Storage ---

export const getAboutPageContent = (): DetailBlock[] => {
  try {
    const stored = localStorage.getItem(ABOUT_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    return [];
  }
};

export const saveAboutPageContent = (blocks: DetailBlock[]): void => {
  try {
    localStorage.setItem(ABOUT_STORAGE_KEY, JSON.stringify(blocks));
  } catch (e) {
    console.error("Storage quota exceeded", e);
    alert("Storage limit reached! Please delete some items.");
  }
};
