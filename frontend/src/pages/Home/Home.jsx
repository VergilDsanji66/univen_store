import React, { useEffect, useMemo, useState } from "react";
import "./Home.css";
import { getAllProducts } from "../../../firebase/services/firebaseFunction";

const Home = () => {
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  // filters
  const [category, setCategory] = useState("All");
  const [residence, setResidence] = useState("All");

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

  // Build unique categories & residences from data (no duplicates)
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

  return (
    <div className="home">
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
          {list.map((p) => (
            <div key={p.id} className="home_card">
              <div className="home_img">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.name || "Product"} />
                ) : (
                  <div className="home_noimg">No image</div>
                )}
              </div>
              <div className="home_body">
                <div className="home_head">
                  <h4 className="home_name">{p.name}</h4>
                  {/* price not requested here; easy to show if you change your mind */}
                </div>
                {p.category && <div className="home_cat">{p.category}</div>}
                {p.description && <p className="home_desc">{p.description}</p>}
                {p.residence && <div className="home_res">📍 {p.residence}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Home;