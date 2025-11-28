import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  compressImage, resizeAndCompressImageExact, saveProduct, getProducts, updateProduct, deleteProduct, 
  getBanners, saveBanners, getSeries, addSeries, deleteSeries, saveSeriesList,
  getLogo, saveLogo, removeLogo, getAboutPageContent, saveAboutPageContent
} from '../services/storage';
import { generateProductContent } from '../services/gemini';
import { getCurrentUser, logout, getUsers, addUser, deleteUser, changePassword } from '../services/auth';
import { ViewState, DetailBlock, Product, Banner, Series, AdminUser } from '../types';

export const Admin: React.FC = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  
  // Navigation State
  const [mainSection, setMainSection] = useState<'inventory' | 'design' | 'users' | 'settings'>('inventory');
  
  // Inventory Sub-tabs
  const [inventoryTab, setInventoryTab] = useState<'products' | 'series'>('products');
  
  // Design Dashboard State
  const [designFeature, setDesignFeature] = useState<'none' | 'banners' | 'branding' | 'about'>('none');

  // --- Product State ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const blockImageInputRef = useRef<HTMLInputElement>(null);
  
  const [name, setName] = useState('');
  const [series, setSeries] = useState('');
  const [price, setPrice] = useState('');
  const [basicInfo, setBasicInfo] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailBlocks, setDetailBlocks] = useState<DetailBlock[]>([]);
  const [images, setImages] = useState<string[]>([]);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingProducts, setExistingProducts] = useState<Product[]>([]);
  
  const [aiStatus, setAiStatus] = useState<ViewState>(ViewState.IDLE);
  const [saveStatus, setSaveStatus] = useState<ViewState>(ViewState.IDLE);

  // --- Banner State ---
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [banners, setBanners] = useState<Banner[]>([]);

  // --- Series State ---
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [newSeriesName, setNewSeriesName] = useState('');

  // --- Branding State ---
  const [currentLogo, setCurrentLogo] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // --- About Page State ---
  const [aboutBlocks, setAboutBlocks] = useState<DetailBlock[]>([]);
  const aboutImageInputRef = useRef<HTMLInputElement>(null);

  // --- Admin User Management State ---
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');

  // --- Settings / Password Change State ---
  const [settingsNewPass, setSettingsNewPass] = useState('');
  const [settingsConfirmPass, setSettingsConfirmPass] = useState('');

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      navigate('/login');
      return;
    }
    setCurrentUser(user);

    loadProducts();
    loadBanners();
    loadSeries();
    setCurrentLogo(getLogo());
    setAboutBlocks(getAboutPageContent());
    if (user.role === 'super_admin') {
      loadAdminUsers();
    }
  }, [navigate]);

  const loadProducts = () => setExistingProducts(getProducts());
  const loadBanners = () => setBanners(getBanners());
  const loadSeries = () => setSeriesList(getSeries());
  const loadAdminUsers = () => setAdminUsers(getUsers());

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // --- Product Actions ---

  const resetForm = () => {
    setName('');
    setSeries('');
    setPrice('');
    setBasicInfo('');
    setShortDescription('');
    setDetailBlocks([]);
    setImages([]);
    setEditingId(null);
    setSaveStatus(ViewState.IDLE);
    setAiStatus(ViewState.IDLE);
    
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (blockImageInputRef.current) blockImageInputRef.current.value = '';
  };

  const handleEdit = (product: Product) => {
    setName(product.name);
    setSeries(product.series || '');
    setPrice(product.price.toString());
    setShortDescription(product.shortDescription);
    setDetailBlocks(product.details || []);
    setImages(product.images);
    setEditingId(product.id);
    setMainSection('inventory');
    setInventoryTab('products');
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this product? This cannot be undone.")) {
      deleteProduct(id);
      loadProducts();
      if (editingId === id) resetForm();
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      const remainingSlots = 6 - images.length;
      const filesToProcess = files.slice(0, remainingSlots);

      if (filesToProcess.length < files.length) {
        alert("You can only upload up to 6 main product images in total.");
      }

      // Use compressImage instead of fileToBase64
      const newImagesBase64 = await Promise.all(
        filesToProcess.map(file => compressImage(file, 800, 0.7))
      );
      
      setImages(prev => [...prev, ...newImagesBase64]);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleAiGenerate = async () => {
    if (!name || !basicInfo) {
      alert("Please provide a product name and some basic info/keywords for the AI.");
      return;
    }
    
    // @ts-ignore
    if (!process.env.API_KEY) {
      alert("API_KEY is not set in the environment. AI features are disabled.");
      return;
    }

    setAiStatus(ViewState.LOADING);
    try {
      const result = await generateProductContent(name, basicInfo);
      if (result.shortDescription) setShortDescription(result.shortDescription);
      if (result.detailText) {
        const newBlock: DetailBlock = {
          id: Date.now().toString(),
          type: 'text',
          content: result.detailText
        };
        setDetailBlocks(prev => [...prev, newBlock]);
      }
      setAiStatus(ViewState.SUCCESS);
    } catch (error) {
      console.error(error);
      setAiStatus(ViewState.ERROR);
      alert("Failed to generate content. Please check console or try again.");
    }
  };

  const addTextBlock = () => {
    const newBlock: DetailBlock = {
      id: Date.now().toString() + Math.random(),
      type: 'text',
      content: ''
    };
    setDetailBlocks([...detailBlocks, newBlock]);
  };

  const addImageBlock = () => blockImageInputRef.current?.click();

  const handleBlockImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await compressImage(file, 800, 0.7);
        const newBlock: DetailBlock = {
          id: Date.now().toString() + Math.random(),
          type: 'image',
          content: base64
        };
        setDetailBlocks([...detailBlocks, newBlock]);
      } catch (err) {
        console.error("Error adding block image", err);
      }
    }
    if (blockImageInputRef.current) blockImageInputRef.current.value = '';
  };

  const removeBlock = (id: string) => setDetailBlocks(detailBlocks.filter(b => b.id !== id));
  
  const updateBlockContent = (id: string, content: string) => {
    setDetailBlocks(detailBlocks.map(b => b.id === id ? { ...b, content } : b));
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === detailBlocks.length - 1) return;
    
    const newBlocks = [...detailBlocks];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newBlocks[index], newBlocks[targetIndex]] = [newBlocks[targetIndex], newBlocks[index]];
    setDetailBlocks(newBlocks);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name || !price || images.length === 0) {
      alert("Please fill in required fields (Name, Price) and upload at least one main image.");
      return;
    }

    setSaveStatus(ViewState.LOADING);

    try {
      const productData = {
        name,
        series,
        price: parseFloat(price),
        shortDescription: shortDescription || basicInfo,
        details: detailBlocks,
        images
      };

      if (editingId) {
        updateProduct(editingId, productData);
        alert("Product updated successfully!");
      } else {
        saveProduct(productData);
        alert("Product created successfully!");
      }

      setSaveStatus(ViewState.SUCCESS);
      loadProducts();
      resetForm();
    } catch (error) {
      setSaveStatus(ViewState.ERROR);
    }
  };

  // --- Banner Actions ---

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      if (banners.length >= 5) {
        alert("You can only have a maximum of 5 banner images.");
        return;
      }
      const file = e.target.files[0];
      try {
        // Force resize to 1500x300 EXACTLY, effectively stretching the image to fit
        const base64 = await resizeAndCompressImageExact(file, 1500, 300, 0.8);
        const newBanner: Banner = { id: Date.now().toString(), image: base64, createdAt: Date.now() };
        const updatedBanners = [...banners, newBanner];
        setBanners(updatedBanners);
        saveBanners(updatedBanners);
      } catch (err) {
        console.error("Error uploading banner", err);
        alert("Failed to process image.");
      }
    }
    if (bannerInputRef.current) bannerInputRef.current.value = '';
  };

  const handleDeleteBanner = (id: string) => {
    const updated = banners.filter(b => b.id !== id);
    setBanners(updated);
    saveBanners(updated);
  };

  // --- Series Actions ---

  const handleAddSeries = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSeriesName.trim()) {
      addSeries(newSeriesName.trim());
      setNewSeriesName('');
      loadSeries();
    }
  };

  const handleDeleteSeries = (id: string) => {
    if (confirm("Delete this series? Products will become 'Uncategorized' if their series is removed.")) {
      deleteSeries(id);
      loadSeries();
    }
  };

  const moveSeries = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === seriesList.length - 1) return;

    const newList = [...seriesList];
    const target = direction === 'up' ? index - 1 : index + 1;
    [newList[index], newList[target]] = [newList[target], newList[index]];
    
    // Update order property
    const updatedWithOrder = newList.map((s, idx) => ({ ...s, order: idx }));
    setSeriesList(updatedWithOrder);
    saveSeriesList(updatedWithOrder);
  };

  // --- Branding Actions ---

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await compressImage(file, 400, 0.8);
        saveLogo(base64);
        setCurrentLogo(base64);
      } catch (err) {
        console.error("Error uploading logo", err);
        alert("Failed to process logo image.");
      }
    }
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleRemoveLogo = () => {
    if (confirm("Remove custom logo and revert to text?")) {
      removeLogo();
      setCurrentLogo(null);
    }
  };

  // --- About Page Actions ---

  const addAboutTextBlock = () => {
    const newBlock: DetailBlock = {
      id: Date.now().toString() + Math.random(),
      type: 'text',
      content: ''
    };
    setAboutBlocks([...aboutBlocks, newBlock]);
  };

  const addAboutImageBlock = () => aboutImageInputRef.current?.click();

  const handleAboutImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await compressImage(file, 1000, 0.7);
        const newBlock: DetailBlock = {
          id: Date.now().toString() + Math.random(),
          type: 'image',
          content: base64
        };
        setAboutBlocks([...aboutBlocks, newBlock]);
      } catch (err) {
        console.error("Error adding about image", err);
      }
    }
    if (aboutImageInputRef.current) aboutImageInputRef.current.value = '';
  };

  const removeAboutBlock = (id: string) => setAboutBlocks(aboutBlocks.filter(b => b.id !== id));
  
  const updateAboutBlockContent = (id: string, content: string) => {
    setAboutBlocks(aboutBlocks.map(b => b.id === id ? { ...b, content } : b));
  };

  const moveAboutBlock = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === aboutBlocks.length - 1) return;
    
    const newBlocks = [...aboutBlocks];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newBlocks[index], newBlocks[targetIndex]] = [newBlocks[targetIndex], newBlocks[index]];
    setAboutBlocks(newBlocks);
  };

  const handleSaveAbout = () => {
    saveAboutPageContent(aboutBlocks);
    alert("About Us page content saved!");
  };

  // --- Admin User Actions ---
  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminUser && newAdminPass) {
      const result = addUser(newAdminUser, newAdminPass);
      if (result.success) {
        setNewAdminUser('');
        setNewAdminPass('');
        loadAdminUsers();
        alert(result.message);
      } else {
        alert(result.message);
      }
    }
  };

  const handleDeleteUser = (id: string) => {
    if (confirm("Are you sure you want to delete this admin?")) {
      deleteUser(id);
      loadAdminUsers();
    }
  };

  // --- Password Change Actions ---
  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    if (settingsNewPass.length < 4) {
      alert("Password must be at least 4 characters.");
      return;
    }

    if (settingsNewPass !== settingsConfirmPass) {
      alert("Passwords do not match.");
      return;
    }

    try {
      changePassword(currentUser.id, settingsNewPass);
      alert("Password changed successfully!");
      setSettingsNewPass('');
      setSettingsConfirmPass('');
      // Update local state to reflect new session data if needed
      setCurrentUser({ ...currentUser, password: settingsNewPass });
    } catch (err) {
      alert("Failed to update password.");
      console.error(err);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Main Header / Navigation */}
        <div className="bg-white rounded-xl shadow-sm p-4 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
           <div className="flex items-center space-x-4">
             <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
             <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full font-semibold">
                {currentUser.username} {currentUser.role === 'super_admin' ? '(Super Admin)' : ''}
             </span>
           </div>

           <div className="flex flex-wrap gap-2 items-center justify-center">
              <div className="flex bg-gray-100 p-1 rounded-lg">
                <button 
                  onClick={() => setMainSection('inventory')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${mainSection === 'inventory' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Inventory
                </button>
                <button 
                  onClick={() => {
                    setMainSection('design');
                    setDesignFeature('none');
                  }}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${mainSection === 'design' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Site Design
                </button>
                {currentUser.role === 'super_admin' && (
                  <button 
                    onClick={() => setMainSection('users')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${mainSection === 'users' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    Admins
                  </button>
                )}
                <button 
                  onClick={() => setMainSection('settings')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${mainSection === 'settings' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Settings
                </button>
              </div>
              <button 
                onClick={handleLogout}
                className="ml-2 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                Logout
              </button>
           </div>
        </div>

        {/* ==================== USER MANAGEMENT SECTION (Super Admin Only) ==================== */}
        {mainSection === 'users' && currentUser.role === 'super_admin' && (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 py-6 px-8">
              <h2 className="text-2xl font-bold text-white">Manage Admin Accounts</h2>
              <p className="text-purple-100 mt-1">Add new administrators or remove existing ones.</p>
            </div>
            <div className="p-8">
              
              {/* Add User Form */}
              <div className="mb-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Add New Admin</h3>
                <form onSubmit={handleAddUser} className="flex flex-col sm:flex-row gap-4">
                   <div className="flex-1">
                     <input
                       type="text"
                       value={newAdminUser}
                       onChange={e => setNewAdminUser(e.target.value)}
                       placeholder="Username"
                       className="shadow-sm focus:ring-purple-500 focus:border-purple-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                       required
                     />
                   </div>
                   <div className="flex-1">
                     <input
                       type="password"
                       value={newAdminPass}
                       onChange={e => setNewAdminPass(e.target.value)}
                       placeholder="Password"
                       className="shadow-sm focus:ring-purple-500 focus:border-purple-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                       required
                     />
                   </div>
                   <button 
                     type="submit"
                     className="inline-flex justify-center py-2 px-6 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
                   >
                     Add Admin
                   </button>
                </form>
              </div>

              {/* User List */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {adminUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{u.username}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${u.role === 'super_admin' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {u.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          {u.role !== 'super_admin' && (
                            <button 
                              onClick={() => handleDeleteUser(u.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          </div>
        )}

        {/* ==================== SETTINGS SECTION (Change Password) ==================== */}
        {mainSection === 'settings' && (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden max-w-2xl mx-auto">
             <div className="bg-gray-800 py-6 px-8">
                <h2 className="text-2xl font-bold text-white">Account Settings</h2>
                <p className="text-gray-300 mt-1">Manage your personal account preferences.</p>
             </div>
             <div className="p-8">
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-yellow-700">
                        You are logged in as <strong>{currentUser.username}</strong>.
                      </p>
                    </div>
                  </div>
                </div>

                <h3 className="text-lg font-medium text-gray-900 mb-4">Change Password</h3>
                <form onSubmit={handlePasswordChange} className="space-y-6">
                   <div>
                     <label className="block text-sm font-medium text-gray-700">New Password</label>
                     <input
                       type="password"
                       value={settingsNewPass}
                       onChange={e => setSettingsNewPass(e.target.value)}
                       className="mt-1 shadow-sm focus:ring-gray-500 focus:border-gray-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                       required
                       minLength={4}
                     />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-gray-700">Confirm New Password</label>
                     <input
                       type="password"
                       value={settingsConfirmPass}
                       onChange={e => setSettingsConfirmPass(e.target.value)}
                       className="mt-1 shadow-sm focus:ring-gray-500 focus:border-gray-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                       required
                     />
                   </div>
                   <div>
                     <button 
                       type="submit"
                       className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                     >
                       Update Password
                     </button>
                   </div>
                </form>
             </div>
          </div>
        )}

        {/* ==================== STORE INVENTORY SECTION ==================== */}
        {mainSection === 'inventory' && (
          <div className="space-y-8">
            {/* Sub Tabs */}
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setInventoryTab('products')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${inventoryTab === 'products' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
              >
                Products
              </button>
              <button
                onClick={() => setInventoryTab('series')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${inventoryTab === 'series' ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
              >
                Series / Collections
              </button>
            </div>

            {/* Products Tab Content */}
            {inventoryTab === 'products' && (
               <div className="space-y-12">
               {/* Form Section */}
               <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                 <div className={`${editingId ? 'bg-amber-600' : 'bg-indigo-600'} py-6 px-8 transition-colors duration-300`}>
                   <div className="flex justify-between items-center">
                     <div>
                       <h2 className="text-2xl font-bold text-white">{editingId ? 'Edit Product' : 'Add New Product'}</h2>
                       <p className="text-indigo-100 mt-1">{editingId ? 'Modify product details below.' : 'Upload images and details for the storefront.'}</p>
                     </div>
                     {editingId && (
                       <button 
                         onClick={resetForm}
                         className="bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-md text-sm font-medium transition-colors"
                       >
                         Cancel Edit
                       </button>
                     )}
                   </div>
                 </div>
   
                 <form onSubmit={handleSubmit} className="py-8 px-8 space-y-8">
                   {/* Basic Info */}
                   <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                     
                     {/* Series Selection Dropdown */}
                     <div className="sm:col-span-6">
                       <label htmlFor="series" className="block text-sm font-medium text-gray-700">Series / Collection</label>
                       <div className="mt-1">
                         <select
                           id="series"
                           value={series}
                           onChange={(e) => setSeries(e.target.value)}
                           className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border bg-white"
                         >
                           <option value="">-- Uncategorized / General --</option>
                           {seriesList.map(s => (
                             <option key={s.id} value={s.name}>{s.name}</option>
                           ))}
                         </select>
                       </div>
                       <p className="mt-1 text-xs text-gray-500">
                          Assign a series to group products on the homepage. Manage series in the "Series" tab.
                       </p>
                     </div>
   
                     <div className="sm:col-span-4">
                       <label htmlFor="name" className="block text-sm font-medium text-gray-700">Product Name *</label>
                       <div className="mt-1">
                         <input
                           type="text"
                           id="name"
                           value={name}
                           onChange={(e) => setName(e.target.value)}
                           className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                           placeholder="e.g. Luxury Leather Tote"
                           required
                         />
                       </div>
                     </div>
   
                     <div className="sm:col-span-2">
                       <label htmlFor="price" className="block text-sm font-medium text-gray-700">Price ($) *</label>
                       <div className="mt-1">
                         <input
                           type="number"
                           id="price"
                           value={price}
                           onChange={(e) => setPrice(e.target.value)}
                           className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                           placeholder="0.00"
                           required
                           min="0"
                           step="0.01"
                         />
                       </div>
                     </div>
                   </div>
   
                   {/* AI Generation Section */}
                   <div className="bg-indigo-50 p-6 rounded-lg border border-indigo-100">
                     <div className="flex justify-between items-center mb-4">
                       <h3 className="text-lg font-medium text-indigo-900 flex items-center">
                         <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                         AI Content Assistant
                       </h3>
                       <button
                         type="button"
                         onClick={handleAiGenerate}
                         disabled={aiStatus === ViewState.LOADING || !name}
                         className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${aiStatus === ViewState.LOADING ? 'opacity-75 cursor-not-allowed' : ''}`}
                       >
                         {aiStatus === ViewState.LOADING ? 'Generating...' : 'Generate Description'}
                       </button>
                     </div>
                     <div className="space-y-4">
                       <div>
                         <label htmlFor="basicInfo" className="block text-sm font-medium text-gray-700">Basic Keywords / Raw Info</label>
                         <textarea
                           id="basicInfo"
                           rows={3}
                           value={basicInfo}
                           onChange={(e) => setBasicInfo(e.target.value)}
                           className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                           placeholder="e.g. Handmade, italian leather, water resistant, good for travel, internal pockets"
                         />
                       </div>
                     </div>
                   </div>
   
                   {/* Summary */}
                   <div>
                     <label htmlFor="shortDescription" className="block text-sm font-medium text-gray-700">Short Description (Summary)</label>
                     <textarea
                       id="shortDescription"
                       rows={2}
                       value={shortDescription}
                       onChange={(e) => setShortDescription(e.target.value)}
                       className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                       required
                     />
                   </div>
   
                   {/* Main Product Images */}
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-2">Main Product Gallery (Max 6) *</label>
                     <div className="grid grid-cols-3 gap-4 mb-4 sm:grid-cols-6">
                       {images.map((img, idx) => (
                         <div key={idx} className="relative aspect-w-1 aspect-h-1 rounded-lg overflow-hidden border border-gray-200 group">
                           <img src={img} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                           <button
                             type="button"
                             onClick={() => removeImage(idx)}
                             className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity text-white"
                           >
                             <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                           </button>
                         </div>
                       ))}
                       {images.length < 6 && (
                         <button
                           type="button"
                           onClick={() => fileInputRef.current?.click()}
                           className="border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center text-gray-400 hover:border-indigo-500 hover:text-indigo-500 transition-colors h-24 sm:h-auto aspect-square"
                         >
                           <svg className="w-8 h-8 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                           <span className="text-xs">Add Gallery Image</span>
                         </button>
                       )}
                     </div>
                     <input
                       type="file"
                       ref={fileInputRef}
                       onChange={handleImageUpload}
                       className="hidden"
                       accept="image/*"
                       multiple
                     />
                   </div>
   
                   {/* Detailed Content Builder */}
                   <div className="border-t border-gray-200 pt-8">
                     <h3 className="text-lg font-medium text-gray-900 mb-4">Product Details Builder</h3>
                     <div className="space-y-6">
                       {detailBlocks.map((block, index) => (
                         <div key={block.id} className="relative bg-gray-50 p-4 rounded-lg border border-gray-200 group">
                           <div className="absolute top-2 right-2 flex space-x-2">
                             <button type="button" onClick={() => moveBlock(index, 'up')} disabled={index === 0} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30">↑</button>
                             <button type="button" onClick={() => moveBlock(index, 'down')} disabled={index === detailBlocks.length - 1} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30">↓</button>
                             <button type="button" onClick={() => removeBlock(block.id)} className="p-1 text-red-400 hover:text-red-600">
                               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                             </button>
                           </div>
                           {block.type === 'text' ? (
                             <div>
                               <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Text Section</label>
                               <textarea
                                 rows={5}
                                 value={block.content}
                                 onChange={(e) => updateBlockContent(block.id, e.target.value)}
                                 className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                               />
                             </div>
                           ) : (
                             <div>
                               <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Image Section</label>
                               <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-white">
                                 {block.content ? (
                                   <img src={block.content} alt="Block detail" className="max-h-64 object-contain" />
                                 ) : <p>Error</p>}
                               </div>
                             </div>
                           )}
                         </div>
                       ))}
                     </div>
   
                     <div className="mt-6 flex space-x-4">
                       <button type="button" onClick={addTextBlock} className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200">+ Add Text</button>
                       <button type="button" onClick={addImageBlock} className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200">+ Add Image</button>
                       <input type="file" ref={blockImageInputRef} onChange={handleBlockImageSelected} className="hidden" accept="image/*" />
                     </div>
                   </div>
   
                   <div className="pt-5 border-t border-gray-200 flex justify-end">
                     <button type="button" onClick={resetForm} className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 mr-3">Cancel</button>
                     <button type="submit" disabled={saveStatus === ViewState.LOADING} className={`inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white ${editingId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'} ${saveStatus === ViewState.LOADING ? 'opacity-75 cursor-not-allowed' : ''}`}>
                       {saveStatus === ViewState.LOADING ? 'Saving...' : (editingId ? 'Update Product' : 'Create Product')}
                     </button>
                   </div>
                 </form>
               </div>
   
               {/* Inventory List */}
               <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                 <div className="px-6 py-5 border-b border-gray-200 bg-gray-50">
                   <h3 className="text-lg font-medium leading-6 text-gray-900">Current Inventory</h3>
                 </div>
                 {existingProducts.length === 0 ? (
                   <div className="p-8 text-center text-gray-500">No products found.</div>
                 ) : (
                   <ul className="divide-y divide-gray-200">
                     {existingProducts.map((product) => (
                       <li key={product.id} className={`p-4 hover:bg-gray-50 transition-colors ${editingId === product.id ? 'bg-amber-50 border-l-4 border-amber-500 pl-3' : ''}`}>
                         <div className="flex items-center justify-between">
                           <div className="flex items-center space-x-4">
                             <div className="h-16 w-16 flex-shrink-0 rounded-md overflow-hidden border border-gray-200 bg-gray-100">
                               {product.images[0] && <img src={product.images[0]} alt="" className="h-full w-full object-cover" />}
                             </div>
                             <div>
                               <div className="flex items-center space-x-2">
                                 <p className="text-sm font-bold text-gray-900">{product.name}</p>
                                 {product.series && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800">{product.series}</span>}
                               </div>
                               <p className="text-sm text-gray-500">${product.price.toLocaleString()}</p>
                             </div>
                           </div>
                           <div className="flex items-center space-x-3">
                             <button onClick={() => handleEdit(product)} className="text-indigo-600 hover:text-indigo-900 text-sm">Edit</button>
                             <button onClick={() => handleDelete(product.id)} className="text-red-600 hover:text-red-900 text-sm">Delete</button>
                           </div>
                         </div>
                       </li>
                     ))}
                   </ul>
                 )}
               </div>
             </div>
            )}

            {/* Series Tab Content */}
            {inventoryTab === 'series' && (
              <div className="space-y-8">
               <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-teal-600 to-emerald-600 py-6 px-8">
                    <h2 className="text-2xl font-bold text-white">Series Management</h2>
                    <p className="text-indigo-100 mt-1">Organize your products into named collections. Reorder them to control display on the homepage.</p>
                  </div>
                  <div className="p-8">
                     <form onSubmit={handleAddSeries} className="flex gap-4 mb-8">
                        <input 
                          type="text" 
                          value={newSeriesName}
                          onChange={(e) => setNewSeriesName(e.target.value)}
                          placeholder="New Series Name (e.g. Winter 2025)"
                          className="flex-1 shadow-sm focus:ring-teal-500 focus:border-teal-500 block w-full sm:text-sm border-gray-300 rounded-md p-3 border"
                        />
                        <button type="submit" disabled={!newSeriesName.trim()} className="inline-flex justify-center py-2 px-6 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50">
                          Add Series
                        </button>
                     </form>
  
                     <div className="border rounded-md divide-y divide-gray-200">
                        {seriesList.length === 0 && <div className="p-4 text-center text-gray-500">No series defined.</div>}
                        {seriesList.map((s, idx) => (
                          <div key={s.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                             <div className="flex items-center gap-3">
                                <span className="text-gray-400 font-mono text-sm">#{idx + 1}</span>
                                <span className="font-medium text-gray-900">{s.name}</span>
                             </div>
                             <div className="flex items-center gap-2">
                                <button type="button" onClick={() => moveSeries(idx, 'up')} disabled={idx === 0} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-20">↑</button>
                                <button type="button" onClick={() => moveSeries(idx, 'down')} disabled={idx === seriesList.length - 1} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-20">↓</button>
                                <button type="button" onClick={() => handleDeleteSeries(s.id)} className="ml-2 text-red-600 hover:text-red-800 text-sm">Delete</button>
                             </div>
                          </div>
                        ))}
                     </div>
                  </div>
               </div>
            </div>
            )}
          </div>
        )}

        {/* ==================== SITE DESIGN SECTION ==================== */}
        {mainSection === 'design' && (
          <div className="space-y-8">
            {designFeature === 'none' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Carousel Card */}
                <button 
                  onClick={() => setDesignFeature('banners')}
                  className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-all border border-transparent hover:border-purple-200 flex flex-col items-center text-center group"
                >
                   <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 mb-4 group-hover:scale-110 transition-transform">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                   </div>
                   <h3 className="text-lg font-bold text-gray-900">Homepage Carousel</h3>
                   <p className="text-sm text-gray-500 mt-2">Manage the large rotating banners at the top of the home page.</p>
                </button>

                {/* Branding Card */}
                <button 
                  onClick={() => setDesignFeature('branding')}
                  className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-all border border-transparent hover:border-gray-300 flex flex-col items-center text-center group"
                >
                   <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 mb-4 group-hover:scale-110 transition-transform">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                   </div>
                   <h3 className="text-lg font-bold text-gray-900">Branding / Logo</h3>
                   <p className="text-sm text-gray-500 mt-2">Upload your site logo and configure brand identity settings.</p>
                </button>

                {/* About Content Card */}
                <button 
                  onClick={() => setDesignFeature('about')}
                  className="bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-all border border-transparent hover:border-blue-200 flex flex-col items-center text-center group"
                >
                   <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mb-4 group-hover:scale-110 transition-transform">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                   </div>
                   <h3 className="text-lg font-bold text-gray-900">About Us Content</h3>
                   <p className="text-sm text-gray-500 mt-2">Edit the text and images displayed on the public "About Us" page.</p>
                </button>

              </div>
            )}

            {/* Feature Editors */}
            {designFeature !== 'none' && (
              <div>
                <button 
                  onClick={() => setDesignFeature('none')} 
                  className="mb-6 flex items-center text-sm text-gray-500 hover:text-gray-900"
                >
                  ← Back to Design Dashboard
                </button>

                {designFeature === 'banners' && (
                   <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 py-6 px-8">
                        <h2 className="text-2xl font-bold text-white">Homepage Carousel</h2>
                        <p className="text-indigo-100 mt-1">Manage the rotating banners. Images will be auto-resized to 1500x300 (stretched if needed).</p>
                      </div>
                      <div className="p-8">
                         <div className="grid grid-cols-1 gap-6">
                            {banners.map((banner, index) => (
                               <div key={banner.id} className="relative bg-gray-50 rounded-lg border border-gray-200 p-2 group">
                                  <div className="aspect-w-16 aspect-h-3 overflow-hidden rounded">
                                     <img src={banner.image} alt={`Banner ${index + 1}`} className="w-full h-full object-cover" />
                                  </div>
                                  <div className="absolute top-4 right-4">
                                     <button onClick={() => handleDeleteBanner(banner.id)} className="bg-white text-red-600 p-2 rounded-full shadow hover:bg-red-50">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                     </button>
                                  </div>
                                  <div className="absolute bottom-4 left-4 bg-black/50 text-white text-xs px-2 py-1 rounded">Slide {index + 1}</div>
                               </div>
                            ))}

                            {banners.length < 5 && (
                               <div 
                                 onClick={() => bannerInputRef.current?.click()}
                                 className="border-2 border-dashed border-gray-300 rounded-lg h-32 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 hover:text-indigo-600 transition-colors"
                               >
                                  <svg className="w-8 h-8 mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                  <span className="text-sm font-medium">Upload New Banner Image (Auto 1500x300)</span>
                               </div>
                            )}
                         </div>
                         <input type="file" ref={bannerInputRef} onChange={handleBannerUpload} className="hidden" accept="image/*" />
                      </div>
                   </div>
                )}

                {designFeature === 'branding' && (
                  <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                    <div className="bg-gradient-to-r from-gray-700 to-gray-900 py-6 px-8">
                      <h2 className="text-2xl font-bold text-white">Branding Settings</h2>
                      <p className="text-gray-200 mt-1">Manage site logo and visual identity.</p>
                    </div>
                    <div className="p-8">
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Site Logo</label>
                        <p className="text-xs text-gray-500 mb-4">
                          Upload a transparent PNG for best results. This replaces the "LuxeShowcase" text in the navigation bar.
                        </p>
                        
                        <div className="flex items-start space-x-6">
                          <div className="flex-shrink-0 h-24 w-64 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 flex items-center justify-center relative overflow-hidden">
                            {currentLogo ? (
                              <img src={currentLogo} alt="Current Logo" className="max-h-16 max-w-full object-contain" />
                            ) : (
                              <span className="text-gray-400 text-sm">No Logo Uploaded</span>
                            )}
                          </div>
                          
                          <div className="flex flex-col space-y-3">
                            <button 
                              onClick={() => logoInputRef.current?.click()}
                              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                            >
                              Upload Image
                            </button>
                            
                            {currentLogo && (
                              <button 
                                onClick={handleRemoveLogo}
                                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-red-600 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                              >
                                Remove Logo
                              </button>
                            )}
                            
                            <input 
                              type="file" 
                              ref={logoInputRef} 
                              onChange={handleLogoUpload} 
                              className="hidden" 
                              accept="image/*"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {designFeature === 'about' && (
                  <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-600 to-cyan-600 py-6 px-8">
                      <h2 className="text-2xl font-bold text-white">About Us Content</h2>
                      <p className="text-blue-100 mt-1">Design the content for the public About Us page.</p>
                    </div>
                    <div className="p-8">
                      <div className="space-y-6">
                        {aboutBlocks.map((block, index) => (
                          <div key={block.id} className="relative bg-gray-50 p-4 rounded-lg border border-gray-200 group">
                            <div className="absolute top-2 right-2 flex space-x-2">
                              <button type="button" onClick={() => moveAboutBlock(index, 'up')} disabled={index === 0} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30">↑</button>
                              <button type="button" onClick={() => moveAboutBlock(index, 'down')} disabled={index === aboutBlocks.length - 1} className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30">↓</button>
                              <button type="button" onClick={() => removeAboutBlock(block.id)} className="p-1 text-red-400 hover:text-red-600">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            </div>
                            {block.type === 'text' ? (
                              <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Text Block (HTML supported)</label>
                                <textarea
                                  rows={5}
                                  value={block.content}
                                  onChange={(e) => updateAboutBlockContent(block.id, e.target.value)}
                                  className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                                  placeholder="Enter text here. HTML tags like <p>, <b>, <ul> are supported."
                                />
                              </div>
                            ) : (
                              <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Image Block</label>
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-white">
                                  {block.content ? (
                                    <img src={block.content} alt="Block detail" className="max-h-64 object-contain" />
                                  ) : <p>Error</p>}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}

                        <div className="flex space-x-4">
                          <button type="button" onClick={addAboutTextBlock} className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200">+ Add Text</button>
                          <button type="button" onClick={addAboutImageBlock} className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200">+ Add Image</button>
                          <input type="file" ref={aboutImageInputRef} onChange={handleAboutImageSelected} className="hidden" accept="image/*" />
                        </div>

                        <div className="pt-5 border-t border-gray-200 flex justify-end">
                           <button 
                             onClick={handleSaveAbout}
                             className="inline-flex justify-center py-2 px-6 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                           >
                             Save Content
                           </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
