import React, { useEffect, useState } from 'react';
import './Profile.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser } from '@fortawesome/free-solid-svg-icons';

// Cloudinary (unsigned)
const CLOUD_NAME = 'daebqt8pr';
const UPLOAD_PRESET = 'mightwork';

const Profile = () => {
  const [toggleShowcase, setToggleShowcase] = useState('my_products');
  const [isProductOpen, setIsProductOpen] = useState(false);

  // form state
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');

  // image state (deferred upload)
  const [selectedFile, setSelectedFile] = useState(null);     // File | null
  const [previewUrl, setPreviewUrl] = useState('');           // local blob preview
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [imageUrl, setImageUrl] = useState('');               // final Cloudinary URL after save

  // close on ESC
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && handleCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewUrl, selectedFile, name, price, description]);

  // clean up blob URLs if preview changes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetForm = () => {
    setName('');
    setPrice('');
    setDescription('');
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setUploading(false);
    setUploadError('');
    setImageUrl('');
  };

  const openModal = () => {
    resetForm();
    setIsProductOpen(true);
  };

  const handleOverlayClick = () => {
    handleCancel();
  };

  const handleCancel = () => {
    // nothing was uploaded yet (deferred), so just clear and close
    resetForm();
    setIsProductOpen(false);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');

    // revoke old preview if any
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

      let finalImageUrl = imageUrl;

      // only upload if a new file is chosen
      if (selectedFile) {
        const json = await uploadToCloudinary(selectedFile);
        finalImageUrl = json.secure_url || json.url || '';
        setImageUrl(finalImageUrl);
      }

      // TODO: replace with your real product save (e.g., Firestore)
      const product = {
        name,
        price: Number(price),
        description,
        imageUrl: finalImageUrl, // may be empty if no image selected
      };
      console.log('Save product:', product);

      // close + reset after successful save
      setIsProductOpen(false);
      resetForm();
    } catch (err) {
      console.error(err);
      setUploadError('Saving failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className='profile'>
      {/* Profile Section */}
      <div className="prof">
        <FontAwesomeIcon className='user_icon' icon={faUser} />
        <div className="names">
          <p>Tshilidzi</p>
          <p>Manakela</p>
        </div>
        <div className="prof_settings">
          <button>Edit Profile</button>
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
              <button onClick={openModal}>Add products</button>
            </div>
            <div className="text_info">
              <h3>Add Your first Products, and sell them at your price</h3>
              <p>Have something to sell? Add them to your profile and sell them around campus all on our app</p>
            </div>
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

      {/* Product Popup (Modal) */}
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
              <h3 id="addProductTitle">Add Product</h3>
              <button className="modal_close" onClick={handleCancel}>✕</button>
            </div>

            <form className="modal_body" onSubmit={handleSubmit}>
              <label>
                Name
                <input
                  type="text"
                  placeholder="e.g. Calculator"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                Description
                <textarea
                  rows="3"
                  placeholder="Short description..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>

              <label>
                Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  disabled={uploading}
                />
              </label>

              {/* Preview + status */}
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
                  disabled={uploading || !name || !price}
                  title={uploading ? 'Please wait' : ''}
                >
                  Save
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
