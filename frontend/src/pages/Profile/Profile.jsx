import React, { useEffect, useState } from 'react';
import './Profile.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faLock } from '@fortawesome/free-solid-svg-icons';
import { onAuthStateChanged, updateProfile } from 'firebase/auth';
import { auth } from '../../../firebase/firebase';

import {
  addProductForUser,
  subscribeToMyProducts,
  updateMyProduct,
  deleteMyProduct,
  upsertUserProfile,
  getUserProfile,
} from '../../../firebase/services/firebaseFunction';
import Navbar from '../../Components/Navbar/Navbar';

// Cloudinary (unsigned)
const CLOUD_NAME = 'daebqt8pr';
const UPLOAD_PRESET = 'mightwork';

const telOk = (s) => /^\+?\d{7,15}$/.test(String(s || '').replace(/\s+/g, ''));

const Profile = () => {
  const [toggleShowcase, setToggleShowcase] = useState('my_products');

  // ----- AUTH USER STATE -----
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // ----- PRODUCTS -----
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  // ----- PRODUCT MODAL STATE -----
  const [isProductOpen, setIsProductOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // form state (product)
  const [prodName, setProdName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');

  // image state (deferred upload)
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // ----- PROFILE (unified modal) -----
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    studentNo: '',
    studentEmail: '',
    onCampus: true,
    residence: '',
    phone: '',
    whatsapp: '',
  });

  // listen to auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // load profile doc to prefill the modal
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const p = await getUserProfile(user.uid);
        setProfileForm({
          displayName: user.displayName || '',
          studentNo: p?.studentNo || '',
          studentEmail: p?.email || user.email || '',
          onCampus: p?.onCampus ?? true,
          residence: p?.residence || '',
          phone: p?.phone || '',
          whatsapp: p?.whatsapp || '',
        });
      } catch {
        // ignore; allow empty defaults
      }
    })();
  }, [user]);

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
        if (isProfileOpen) closeProfileModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProductOpen, isProfileOpen, previewUrl, selectedFile, prodName, price, description, category]);

  // clean up blob URLs if preview changes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displayName =
    user?.displayName?.trim() ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Your name';

  // Profile completeness (controls lock + prompt)
  const isProfileIncomplete =
    !profileForm.displayName?.trim() ||
    !profileForm.studentNo?.trim() ||
    !profileForm.studentEmail?.trim() ||
    !profileForm.phone?.trim() ||
    (profileForm.onCampus && !profileForm.residence?.trim());

  // ---------- PROFILE MODAL ----------
  const openProfileModal = () => {
    setProfileError('');
    setIsProfileOpen(true);
  };
  const closeProfileModal = () => {
    setIsProfileOpen(false);
    setProfileSaving(false);
    setProfileError('');
  };
  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');

    // simple validation
    if (!profileForm.displayName.trim()) return setProfileError('Please enter your name.');
    if (!profileForm.studentNo.trim()) return setProfileError('Student number is required.');
    if (!profileForm.studentEmail.trim()) return setProfileError('Student email is required.');
    if (!profileForm.phone.trim() || !telOk(profileForm.phone)) return setProfileError('Enter a valid phone number.');
    if (profileForm.whatsapp && !telOk(profileForm.whatsapp)) return setProfileError('Enter a valid WhatsApp number.');
    if (profileForm.onCampus && !profileForm.residence.trim()) return setProfileError('Residence is required for on-campus.');

    try {
      setProfileSaving(true);

      // update Firebase Auth displayName if changed
      if (auth.currentUser && profileForm.displayName.trim() !== (user?.displayName || '')) {
        await updateProfile(auth.currentUser, { displayName: profileForm.displayName.trim() });
        setUser({ ...auth.currentUser, displayName: profileForm.displayName.trim() });
      }

      // upsert Firestore user profile
      await upsertUserProfile({
        uid: auth.currentUser.uid,
        studentNo: profileForm.studentNo.trim(),
        studentEmail: profileForm.studentEmail.trim(),
        onCampus: !!profileForm.onCampus,
        residence: profileForm.residence.trim(),
        phone: profileForm.phone.trim(),
        whatsapp: profileForm.whatsapp.trim() || null,
      });

      closeProfileModal();
    } catch (err) {
      setProfileError(err?.message || 'Failed to save profile.');
    } finally {
      setProfileSaving(false);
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
      <Navbar/>

      {/* Profile Header */}
      <div className="prof">
        <FontAwesomeIcon className='user_icon' icon={faUser} />

        <div className="names">
          <p className="display-name">{displayName}</p>
        </div>

        {/* NEW: Details under the name */}
        <div className="profile_details">
          <div className="detail_row">
            <span>Student No:</span>
            {profileForm.studentNo || '—'}
          </div>
          <div className="detail_row">
            <span>Email:</span>
            {profileForm.studentEmail || user?.email || '—'}
          </div>
          <div className="detail_row">
            <span>Residence:</span>
            
              {profileForm.onCampus ? 'On-campus' : 'Off-campus'}
              {profileForm.residence ? ` • ${profileForm.residence}` : ''}
            
          </div>
          <div className="detail_row">
            <span>Phone:</span>
            {profileForm.phone || '—'}
          </div>
          <div className="detail_row">
            <span>WhatsApp:</span>
            {profileForm.whatsapp || '—'}
          </div>
        </div>
      </div>

      {/* Toggle Sections */}
      <div className="showcase">
        {toggleShowcase === 'my_products' && (
          <div className="active products">
            <div className="prod">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2>My Products</h2>
                {isProfileIncomplete && (
                  <span className="lock_badge" title="Complete your profile">
                    <FontAwesomeIcon icon={faLock} />
                    <span>Profile incomplete</span>
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={openProfileModal}>Edit profile</button>
                <button onClick={openAddModal}>Add product</button>
              </div>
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

      {/* ===== PROFILE EDIT MODAL ===== */}
      {isProfileOpen && (
        <div className="modal_overlay" onClick={closeProfileModal}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editProfileTitle"
          >
            <div className="modal_header">
              <h3 id="editProfileTitle">Edit Profile</h3>
              <button className="modal_close" onClick={closeProfileModal}>✕</button>
            </div>

            <form className="modal_body" onSubmit={saveProfile}>
              <label>
                Display name
                <input
                  type="text"
                  placeholder="e.g. Tshilidzi Manakela"
                  value={profileForm.displayName}
                  onChange={(e) => setProfileForm(f => ({ ...f, displayName: e.target.value }))}
                  required
                />
              </label>

              <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                <label>
                  Student number
                  <input
                    type="text"
                    placeholder="e.g. 28000001"
                    value={profileForm.studentNo}
                    onChange={(e) => setProfileForm(f => ({ ...f, studentNo: e.target.value }))}
                    required
                  />
                </label>
                <label>
                  Student email
                  <input
                    type="email"
                    className='label_f'
                    placeholder="e.g. 28000001@univen.ac.za"
                    value={profileForm.studentEmail}
                    onChange={(e) => setProfileForm(f => ({ ...f, studentEmail: e.target.value }))}
                    required
                  />
                </label>
              </div>

              <div className="toggle-row" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>Residence type</span>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={profileForm.onCampus}
                    onChange={(e) => setProfileForm(f => ({ ...f, onCampus: e.target.checked }))}
                  />
                  <span className="slider" />
                </label>
                <span className="toggle-label">{profileForm.onCampus ? 'On-campus' : 'Off-campus'}</span>
              </div>

              <label>
                {profileForm.onCampus ? 'Residence' : 'Residence (optional if off-campus)'}
                <input
                  type="text"
                  placeholder={profileForm.onCampus ? 'e.g. Riverside Residence' : 'e.g. Address / Area'}
                  value={profileForm.residence}
                  onChange={(e) => setProfileForm(f => ({ ...f, residence: e.target.value }))}
                  required={profileForm.onCampus}
                />
              </label>

              <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                <label>
                  Phone number
                  <input
                    type="tel"
                    className='label_f'
                    inputMode="tel"
                    placeholder="+27 82 123 4567"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm(f => ({ ...f, phone: e.target.value }))}
                    required
                  />
                </label>
                <label>
                  WhatsApp number (optional)
                  <input
                    type="tel"
                    className='label_f'
                    inputMode="tel"
                    placeholder="+27 82 987 6543"
                    value={profileForm.whatsapp}
                    onChange={(e) => setProfileForm(f => ({ ...f, whatsapp: e.target.value }))}
                  />
                </label>
              </div>

              {profileError && <div className="upload_error">{profileError}</div>}

              <div className="modal_actions">
                <button type="button" className="btn_secondary" onClick={closeProfileModal} disabled={profileSaving}>Cancel</button>
                <button type="submit" className="btn_primary" disabled={profileSaving}>{profileSaving ? 'Saving…' : 'Save'}</button>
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
                <input type="text" placeholder="e.g. Calculator" value={prodName} onChange={(e) => setProdName(e.target.value)} required />
              </label>

              <label>
                Price (ZAR)
                <input type="number" min="0" step="0.01" placeholder="e.g. 120.00" value={price} onChange={(e) => setPrice(e.target.value)} required />
              </label>

              <label>
                Category
                <input type="text" placeholder="e.g. Electronics" value={category} onChange={(e) => setCategory(e.target.value)} required />
              </label>

              <label>
                Description
                <textarea rows="3" placeholder="Short description..." value={description} onChange={(e) => setDescription(e.target.value)} />
              </label>

              <label>
                Image {editMode && imageUrl ? <small>(leave empty to keep current)</small> : null}
                <input type="file" accept="image/*" onChange={handleFileSelect} disabled={uploading} />
              </label>

              {editMode && imageUrl && !previewUrl && (
                <div className="image_preview"><img src={imageUrl} alt="Current" /></div>
              )}
              {previewUrl && (
                <div className="image_preview"><img src={previewUrl} alt="Preview" /></div>
              )}

              {uploading && <div className="upload_status">Uploading & saving…</div>}
              {uploadError && <div className="upload_error">{uploadError}</div>}

              <div className="modal_actions">
                <button type="button" className="btn_secondary" onClick={handleCancel} disabled={uploading}>Cancel</button>
                <button type="submit" className="btn_primary" disabled={uploading || !prodName || !price || !category} title={uploading ? 'Please wait' : ''}>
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
