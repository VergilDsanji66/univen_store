import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../../Components/Navbar/Navbar";
import "./Payment.css";

import { useAuth } from "../../Contexts/authContext/Authication";
import {
  subscribeCartForUser,
  removeCartItemForUser,
} from "../../../firebase/services/firebaseFunction";

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userLoggedIn } = useAuth();

  // status & reference from navigation state
  const ref = location.state?.ref || null;
  const passedStatus = location.state?.status || null;
  // If only ref was passed, assume success but mark as unverified
  const status = passedStatus || (ref ? "success" : "pending");
  const unverified = !!ref && !passedStatus;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Subscribe to cart so we can show a slip of what was bought
  useEffect(() => {
    if (!userLoggedIn) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeCartForUser(
      (rows) => {
        setItems(rows);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub && unsub();
  }, [userLoggedIn]);

  const total = useMemo(
    () =>
      items.reduce(
        (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
        0
      ),
    [items]
  );

  const formatR = (n) => `R ${Number(n || 0).toFixed(2)}`;

  const clearCart = async () => {
    // remove each item from cart
    await Promise.all(items.map((it) => removeCartItemForUser(it.productId)));
  };

  const handleComplete = async () => {
    try {
      await clearCart();
      navigate("/home", { replace: true });
    } catch (e) {
      console.error("Failed to clear cart:", e);
      navigate("/home", { replace: true });
    }
  };

  const StatusPill = () => {
    const base = "pill";
    if (status === "success") return <span className={`${base} success`}>Payment Successful{unverified ? "" : ""}</span>;
    if (status === "failed") return <span className={`${base} failed`}>Payment Failed</span>;
    return <span className={`${base} pending`}>Payment Pending</span>;
  };

  if (!userLoggedIn) {
    return (
      <div className="payment">
        <Navbar />
        <div className="payment_box">
          <h2>Payment</h2>
          <p>Please log in to view your payment details.</p>
          <button className="btn_primary" onClick={() => navigate("/login")}>Go to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="payment">
      <Navbar />

      <div className="payment_box">
        <div className="payment_header">
          <h2>Payment</h2>
          <StatusPill />
        </div>

        {ref && (
          <div className="payment_ref">
            <span>Reference:</span> <code>{ref}</code>
          </div>
        )}

        {loading && <p className="muted">Loading your slip…</p>}

        {!loading && (
          <>
            {items.length === 0 ? (
              <div className="empty">
                <p>No items to show.</p>
                <button className="btn_secondary" onClick={() => navigate("/home")}>
                  Back to Home
                </button>
              </div>
            ) : (
              <>
                <div className="slip">
                  <div className="slip_head">
                    <span>Item</span>
                    <span className="right">Qty</span>
                    <span className="right">Price</span>
                    <span className="right">Line Total</span>
                  </div>
                  <div className="slip_rows">
                    {items.map((it) => (
                      <div className="slip_row" key={it.id}>
                        <div className="slip_item">
                          <div className="thumb">
                            {it.imageUrl ? (
                              <img src={it.imageUrl} alt={it.name || "Item"} />
                            ) : (
                              <div className="noimg">No image</div>
                            )}
                          </div>
                          <div className="meta">
                            <div className="name">{it.name}</div>
                            {it.category && <div className="sub">{it.category}</div>}
                            {it.residence && <div className="sub">📍 {it.residence}</div>}
                          </div>
                        </div>
                        <div className="right">{it.quantity}</div>
                        <div className="right">{formatR(it.price)}</div>
                        <div className="right">
                          {formatR(Number(it.price) * Number(it.quantity || 1))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="slip_total">
                    <span>Total</span>
                    <strong>{formatR(total)}</strong>
                  </div>
                </div>

                <div className="payment_actions">
                  {status === "success" ? (
                    <>
                      <button className="btn_primary" onClick={handleComplete}>
                        Complete Order
                      </button>
                      <button className="btn_secondary" onClick={() => navigate("/home")}>
                        Back to Home
                      </button>
                    </>
                  ) : status === "failed" ? (
                    <>
                      <button className="btn_primary" onClick={() => navigate("/cart")}>
                        Retry Payment
                      </button>
                      <button className="btn_secondary" onClick={() => navigate("/home")}>
                        Back to Home
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="btn_primary" onClick={() => navigate("/cart")}>
                        Return to Cart
                      </button>
                      <button className="btn_secondary" onClick={() => navigate("/home")}>
                        Back to Home
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Payment;
