import React, { useEffect, useMemo, useState } from "react";
import "../Home/Home.css"; // reuse the same card/grid styles
import Navbar from "../../Components/Navbar/Navbar";
import { useAuth } from "../../Contexts/authContext/Authication";
import {
  subscribeFavoritesForUser,
  removeFavoriteForUser,
  getCartIdsForUser,
  addCartItemForUser,
  removeCartItemForUser,
} from "../../../firebase/services/firebaseFunction";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faCartShopping } from "@fortawesome/free-solid-svg-icons";

const Favorites = () => {
  const { userLoggedIn } = useAuth();

  const [favs, setFavs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const [cartIds, setCartIds] = useState(new Set());

  // filters
  const [category, setCategory] = useState("All");
  const [residence, setResidence] = useState("All");

  // Live favorites
  useEffect(() => {
    if (!userLoggedIn) {
      setFavs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeFavoritesForUser(
      (rows) => {
        setFavs(rows);
        setLoading(false);
      },
      (e) => {
        setErr(e?.message || "Failed to load favorites.");
        setLoading(false);
      }
    );
    return () => unsub && unsub();
  }, [userLoggedIn]);

  // Load cart ids for toggle state
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!userLoggedIn) {
        if (mounted) setCartIds(new Set());
        return;
      }
      try {
        const ids = await getCartIdsForUser();
        if (mounted) setCartIds(ids);
      } catch {
        /* ignore */
      }
    })();
    return () => { mounted = false; };
  }, [userLoggedIn]);

  // unique categories & residences from favs
  const categories = useMemo(() => {
    const s = new Set();
    favs.forEach(p => p.category && s.add(p.category));
    return ["All", ...Array.from(s).sort((a,b)=>a.localeCompare(b))];
  }, [favs]);

  const residences = useMemo(() => {
    const s = new Set();
    favs.forEach(p => p.residence && s.add(p.residence));
    return ["All", ...Array.from(s).sort((a,b)=>a.localeCompare(b))];
  }, [favs]);

  // Filtered list
  const list = useMemo(() => {
    return favs.filter(p => {
      const byCat = category === "All" || p.category === category;
      const byRes = residence === "All" || p.residence === residence;
      return byCat && byRes;
    });
  }, [favs, category, residence]);

  // actions
  const removeFav = async (productId) => {
    try {
      await removeFavoriteForUser(productId);
      // snapshot refreshes automatically
    } catch (e) {
      console.error("Remove favorite failed:", e);
      alert(e?.message || "Could not remove from favorites.");
    }
  };

  const toggleCart = async (p) => {
    const pid = p.productId || p.id;
    const inCart = cartIds.has(pid);
    try {
      if (inCart) {
        await removeCartItemForUser(pid);
        const next = new Set(cartIds);
        next.delete(pid);
        setCartIds(next);
      } else {
        // favorites docs already include product fields
        await addCartItemForUser({
          id: pid,
          name: p.name || "",
          price: p.price || 0,
          category: p.category || "",
          imageUrl: p.imageUrl || "",
          description: p.description || "",
          residence: p.residence || "",
        });
        const next = new Set(cartIds);
        next.add(pid);
        setCartIds(next);
      }
    } catch (e) {
      console.error("Cart toggle failed:", e);
      alert(e?.message || "Could not update cart.");
    }
  };

  return (
    <div className="home">
      <Navbar />

      <div className="home_bar">
        <h2>Favorites</h2>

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

      {loading && <p className="muted">Loading favorites…</p>}
      {err && <p className="error_text">{err}</p>}

      {!loading && !err && list.length === 0 && (
        <div className="empty">
          <p>No favorites yet.</p>
        </div>
      )}

      {!loading && !err && list.length > 0 && (
        <div className="home_grid">
          {list.map((p) => {
            const pid = p.productId || p.id;
            const inCart = cartIds.has(pid);
            return (
              <div key={p.id} className="home_card">
                <div className="home_img">
                  {p.imageUrl ? (
                    <div className="img_hom">
                      {/* Match Home: actions over the image */}
                      <div className="home_actions">
                        <button
                          className="home_icon_btn fav"
                          title="Remove from favorites"
                          onClick={() => removeFav(pid)}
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

export default Favorites;
