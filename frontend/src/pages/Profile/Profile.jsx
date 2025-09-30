import React, { useEffect, useState } from 'react';
import './Profile.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser } from '@fortawesome/free-solid-svg-icons';
import { onAuthStateChanged, updateProfile } from 'firebase/auth';
import { auth } from '../../../firebase/firebase';

import {
  addProductForUser,
  subscribeToMyProducts,
  updateMyProduct,
  deleteMyProduct,
} from '../../../firebase/services/firebaseFunction';

// Cloudinary (unsigned)
const CLOUD_NAME = 'daebqt8pr';
const UPLOAD_PRESET = 'mightwork';

const Profile = () => {
  const [toggleShowcase, setToggleShowcase] = useState('my_products');

  // ----- AUTH USER STATE -----
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // name edit modal
  const [isNameOpen, setIsNameOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameError, setNameError] = useState('');

  // ----- PRODUCTS -----
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  // ----- PRODUCT MODAL STATE -----
  const [isProductOpen, setIsProductOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // form state
  const [prodName, setProdName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState(''); // NEW
  const [description, setDescription] = useState('');

  // image state (deferred upload)
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // listen to auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // subscribe to my products when user is ready
  useEffect(() => {
    if (!user) {
      setProducts([]);
      setProductsLoading(false);
      return;
    }
    setProductsLoading(true);
    const unsub = subscribeToMyProducts((items) => {
      setProducts(items);
      setProductsLoading(false);
    });
    return () => unsub && unsub();
  }, [user]);

  // close on ESC for modals
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (isProductOpen) handleCancel();
        if (isNameOpen) closeNameModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProductOpen, isNameOpen, previewUrl, selectedFile, prodName, price, description, category]);

  // clean up blob URLs if preview changes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displayName =
    user?.displayName?.trim() ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Add your name';

  // ---------- NAME MODAL ----------
  const openNameModal = () => {
    setNameError('');
    setNameInput(user?.displayName || '');
    setIsNameOpen(true);
  };
  const closeNameModal = () => {
    setIsNameOpen(false);
    setNameSaving(false);
    setNameError('');
  };
  const saveName = async (e) => {
    e.preventDefault();
    const newName = nameInput.trim();
    if (!newName) return setNameError('Please enter a name.');
    if (!auth.currentUser) return setNameError('No user session.');
    try {
      setNameSaving(true);
      setNameError('');
      await updateProfile(auth.currentUser, { displayName: newName });
      setUser({ ...auth.currentUser, displayName: newName });
      closeNameModal();
    } catch (err) {
      setNameError(err?.message || 'Failed to save name.');
    } finally {
      setNameSaving(false);
    }
  };

  // ---------- PRODUCT MODAL ----------
  const resetForm = () => {
    setProdName('');
    setPrice('');
    setCategory('');
    setDescription('');
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setUploading(false);
    setUploadError('');
    setImageUrl('');
    setEditMode(false);
    setEditingId(null);
  };

  const openAddModal = () => {
    resetForm();
    setEditMode(false);
    setIsProductOpen(true);
  };

  const openEditModal = (product) => {
    resetForm();
    setEditMode(true);
    setEditingId(product.id);
    setProdName(product.name || '');
    setPrice(product.price ?? '');
    setCategory(product.category || '');
    setDescription(product.description || '');
    setImageUrl(product.imageUrl || '');
    setIsProductOpen(true);
  };

  const handleOverlayClick = () => handleCancel();

  const handleCancel = () => {
    resetForm();
    setIsProductOpen(false);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);
  };

  const uploadToCloudinary = async (file) => {
    const data = new FormData();
    data.append('file', file);
    data.append('upload_preset', UPLOAD_PRESET);
    data.append('cloud_name', CLOUD_NAME);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: 'POST',
      body: data,
    });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Cloudinary upload failed: ${res.status} ${t}`);
    }
    return res.json();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');

    try {
      setUploading(true);

      // 1) Upload new image if selected
      let finalImageUrl = imageUrl;
      if (selectedFile) {
        const json = await uploadToCloudinary(selectedFile);
        finalImageUrl = json.secure_url || json.url || '';
        setImageUrl(finalImageUrl);
      }

      // 2) Add or Update Firestore
      if (editMode && editingId) {
        await updateMyProduct(editingId, {
          name: prodName,
          price: Number(price),
          category,
          description,
          imageUrl: finalImageUrl,
        });
      } else {
        await addProductForUser({
          name: prodName,
          price: Number(price),
          category,
          description,
          imageUrl: finalImageUrl,
        });
      }

      // 3) Close + reset
      setIsProductOpen(false);
      resetForm();
    } catch (err) {
      console.error(err);
      setUploadError('Saving failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product? This cannot be undone.')) return;
    try {
      await deleteMyProduct(id);
      // onSnapshot will auto-refresh the grid
    } catch (err) {
      console.error(err);
      alert(err?.message || 'Failed to delete.');
    }
  };

  if (authLoading) {
    return <div className="profile loading">Loading…</div>;
  }

  return (
    <div className='profile'>
      {/* Profile Section */}
      <div className="prof">
        <FontAwesomeIcon className='user_icon' icon={faUser} />

        <div className="names">
          <p className="display-name">{displayName}</p>
          {!user?.displayName && (
            <p className="name-hint">Complete your profile by adding your name.</p>
          )}
        </div>

        <div className="prof_settings">
          <button onClick={openNameModal}>
            {user?.displayName ? 'Edit Profile' : 'Add Name'}
          </button>
        </div>

        {/* Menu Tabs */}
        <ul className="prof_options">
          <li
            className={toggleShowcase === 'my_products' ? 'active' : ''}
            onClick={() => setToggleShowcase('my_products')}
          >
            My Products
          </li>
          <li
            className={toggleShowcase === 'favorites' ? 'active' : ''}
            onClick={() => setToggleShowcase('favorites')}
          >
            Favorites
          </li>
          <li
            className={toggleShowcase === 'sold' ? 'active' : ''}
            onClick={() => setToggleShowcase('sold')}
          >
            Sold
          </li>
        </ul>
      </div>

      {/* Toggle Sections */}
      <div className="showcase">
        {toggleShowcase === 'my_products' && (
          <div className="active products">
            <div className="prod">
              <h2>My Products</h2>
              <button onClick={openAddModal}>Add product</button>
            </div>

            {productsLoading ? (
              <p>Loading your products…</p>
            ) : products.length === 0 ? (
              <div className="text_info">
                <h3>Add your first products and set your price</h3>
                <p>Have something to sell? Add it to your profile and sell around campus on our app.</p>
              </div>
            ) : (
              <div className="product_grid">
                {products.map((p) => (
                  <div className="product_card" key={p.id}>
                    <div className="product_image">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name || 'Product'} />
                      ) : (
                        <div className="no_image">No image</div>
                      )}
                    </div>
                    <div className="product_body">
                      <div className="product_header">
                        <h4 className="product_name">{p.name}</h4>
                        <span className="product_price">
                          {typeof p.price === 'number' ? `R ${p.price.toFixed(2)}` : `R ${p.price}`}
                        </span>
                      </div>
                      {p.category && <div className="product_category">{p.category}</div>}
                      {p.description && <p className="product_desc">{p.description}</p>}
                    </div>
                    <div className="product_actions">
                      <button className="btn_secondary" onClick={() => openEditModal(p)}>Edit</button>
                      <button className="btn_danger" onClick={() => handleDelete(p.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {toggleShowcase === 'favorites' && (
          <div className="active">
            <h2>Favorites</h2>
            <p>Here are your favorite items...</p>
          </div>
        )}

        {toggleShowcase === 'sold' && (
          <div className="active">
            <h2>Sold Items</h2>
            <p>Here are the items you have sold...</p>
          </div>
        )}
      </div>

      {/* ===== NAME EDIT MODAL ===== */}
      {isNameOpen && (
        <div className="modal_overlay" onClick={closeNameModal}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editNameTitle"
          >
            <div className="modal_header">
              <h3 id="editNameTitle">{user?.displayName ? 'Edit Name' : 'Add Your Name'}</h3>
              <button className="modal_close" onClick={closeNameModal}>✕</button>
            </div>

            <form className="modal_body" onSubmit={saveName}>
              <label>
                Display name
                <input
                  type="text"
                  placeholder="e.g. Tshilidzi Manakela"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  required
                />
              </label>

              {nameError && <div className="upload_error">{nameError}</div>}

              <div className="modal_actions">
                <button
                  type="button"
                  className="btn_secondary"
                  onClick={closeNameModal}
                  disabled={nameSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn_primary"
                  disabled={nameSaving || !nameInput.trim()}
                >
                  {nameSaving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== PRODUCT ADD/EDIT MODAL ===== */}
      {isProductOpen && (
        <div className="modal_overlay" onClick={handleOverlayClick}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="addProductTitle"
          >
            <div className="modal_header">
              <h3 id="addProductTitle">{editMode ? 'Edit Product' : 'Add Product'}</h3>
              <button className="modal_close" onClick={handleCancel}>✕</button>
            </div>

            <form className="modal_body" onSubmit={handleSubmit}>
              <label>
                Name
                <input
                  type="text"
                  placeholder="e.g. Calculator"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  required
                />
              </label>

              <label>
                Price (ZAR)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="e.g. 120.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </label>

              <label>
                Category
                <input
                  type="text"
                  placeholder="e.g. Electronics"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  rows="3"
                  placeholder="Short description..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>

              <label>
                Image {editMode && imageUrl ? <small>(leave empty to keep current)</small> : null}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  disabled={uploading}
                />
              </label>

              {/* Existing image (edit mode) */}
              {editMode && imageUrl && !previewUrl && (
                <div className="image_preview">
                  <img src={imageUrl} alt="Current" />
                </div>
              )}

              {/* Preview new selection */}
              {previewUrl && (
                <div className="image_preview">
                  <img src={previewUrl} alt="Preview" />
                </div>
              )}

              {uploading && <div className="upload_status">Uploading & saving…</div>}
              {uploadError && <div className="upload_error">{uploadError}</div>}

              <div className="modal_actions">
                <button
                  type="button"
                  className="btn_secondary"
                  onClick={handleCancel}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn_primary"
                  disabled={uploading || !prodName || !price || !category}
                  title={uploading ? 'Please wait' : ''}
                >
                  {editMode ? 'Save changes' : 'Save'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
