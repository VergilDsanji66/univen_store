import React, { useEffect, useMemo, useState } from "react";
import "./Home.css";
import Navbar from "../../Components/Navbar/Navbar";
import { useAuth } from "../../Contexts/authContext/Authication";
import {
  getAllProducts,
  getFavoriteIdsForUser,
  addFavoriteForUser,
  removeFavoriteForUser,
  getCartIdsForUser,
  addCartItemForUser,
  removeCartItemForUser,
} from "../../../firebase/services/firebaseFunction";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faCartShopping } from "@fortawesome/free-solid-svg-icons";

const Home = () => {
  const { userLoggedIn } = useAuth();

  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  // toggled states
  const [favIds, setFavIds] = useState(new Set());
  const [cartIds, setCartIds] = useState(new Set());

  // filters
  const [category, setCategory] = useState("All");
  const [residence, setResidence] = useState("All");

  // Load products
  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const items = await getAllProducts();
        if (!isMounted) return;
        setAll(items);
      } catch (e) {
        if (!isMounted) return;
        setErr(e?.message || "Failed to load products.");
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  // Load favorites
  useEffect(() => {
    let isMounted = true;
    (async () => {
      if (!userLoggedIn) {
        if (isMounted) setFavIds(new Set());
        return;
      }
      try {
        const ids = await getFavoriteIdsForUser();
        if (isMounted) setFavIds(ids);
      } catch {}
    })();
    return () => { isMounted = false; };
  }, [userLoggedIn]);

  // Load cart
  useEffect(() => {
    let isMounted = true;
    (async () => {
      if (!userLoggedIn) {
        if (isMounted) setCartIds(new Set());
        return;
      }
      try {
        const ids = await getCartIdsForUser();
        if (isMounted) setCartIds(ids);
      } catch {}
    })();
    return () => { isMounted = false; };
  }, [userLoggedIn]);

  // Build unique categories & residences
  const categories = useMemo(() => {
    const set = new Set();
    all.forEach(p => p.category && set.add(p.category));
    return ["All", ...Array.from(set).sort((a,b)=>a.localeCompare(b))];
  }, [all]);

  const residences = useMemo(() => {
    const set = new Set();
    all.forEach(p => p.residence && set.add(p.residence));
    return ["All", ...Array.from(set).sort((a,b)=>a.localeCompare(b))];
  }, [all]);

  // Filtered list
  const list = useMemo(() => {
    return all.filter(p => {
      const byCat = category === "All" || p.category === category;
      const byRes = residence === "All" || p.residence === residence;
      return byCat && byRes;
    });
  }, [all, category, residence]);

  // --- Actions ---
  const toggleFavorite = async (p) => {
    if (!userLoggedIn) return alert("Please login to favorite items.");
    const isFav = favIds.has(p.id);
    try {
      if (isFav) {
        await removeFavoriteForUser(p.id);
        const next = new Set(favIds);
        next.delete(p.id);
        setFavIds(next);
      } else {
        await addFavoriteForUser(p);
        const next = new Set(favIds);
        next.add(p.id);
        setFavIds(next);
      }
    } catch (e) {
      console.error("Favorite toggle failed:", e);
    }
  };

  const toggleCart = async (p) => {
    if (!userLoggedIn) return alert("Please login to add to cart.");
    const inCart = cartIds.has(p.id);
    try {
      if (inCart) {
        await removeCartItemForUser(p.id);
        const next = new Set(cartIds);
        next.delete(p.id);
        setCartIds(next);
      } else {
        await addCartItemForUser(p);
        const next = new Set(cartIds);
        next.add(p.id);
        setCartIds(next);
      }
    } catch (e) {
      console.error("Cart toggle failed:", e);
    }
  };

  return (
    <div className="home">
      <Navbar />

      <div className="home_bar">
        <h2>Marketplace</h2>

        <div className="filters">
          <div className="filter">
            <label htmlFor="cat">Category</label>
            <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="filter">
            <label htmlFor="res">Residence</label>
            <select id="res" value={residence} onChange={(e) => setResidence(e.target.value)}>
              {residences.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          {(category !== "All" || residence !== "All") && (
            <button className="btn_clear" onClick={() => { setCategory("All"); setResidence("All"); }}>
              Clear
            </button>
          )}
        </div>
      </div>

      {loading && <p className="muted">Loading products…</p>}
      {err && <p className="error_text">{err}</p>}

      {!loading && !err && list.length === 0 && (
        <div className="empty">
          <p>No products match your filters.</p>
        </div>
      )}

      {!loading && !err && list.length > 0 && (
        <div className="home_grid">
          {list.map((p) => {
            const isFav = favIds.has(p.id);
            const inCart = cartIds.has(p.id);
            return (
              <div key={p.id} className="home_card">
                <div className="home_img">
                  {p.imageUrl ? (
                    <div className="img_hom">
                      <div className="home_actions">
                        <button
                          className={`home_icon_btn ${isFav ? "fav" : "notfav"}`}
                          title={isFav ? "Remove from favorites" : "Add to favorites"}
                          onClick={() => toggleFavorite(p)}
                        >
                          <FontAwesomeIcon icon={faHeart} />
                        </button>

                        <button
                          className={`home_icon_btn ${inCart ? "in-cart" : "not-in-cart"}`}
                          title={inCart ? "Remove from cart" : "Add to cart"}
                          onClick={() => toggleCart(p)}
                        >
                          <FontAwesomeIcon icon={faCartShopping} />
                        </button>
                      </div>
                      <img src={p.imageUrl} alt={p.name || "Product"} /> 
                    </div>
                  ) : (
                    <div className="home_noimg">No image</div>
                  )}
                </div>

                <div className="home_body">
                  <div className="home_head">
                    <h4 className="home_name">{p.name}</h4>
                    <span className="home_price">R {Number(p.price || 0).toFixed(2)}</span>
                  </div>
                  <div className="home_info">
                    {p.category && <p className="home_cat">Caregory: {p.category}</p>}
                    {p.description && <p className="home_desc">Name: {p.description}</p>}
                    {p.residence && <p className="home_res">Res: {p.residence}</p>}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Home;
