import React, { useEffect, useMemo, useState } from "react";
import "./Cart.css";
import Navbar from "../../Components/Navbar/Navbar";
import { useAuth } from "../../Contexts/authContext/Authication";
import {
  subscribeCartForUser,
  updateCartItemQuantity,
  removeCartItemForUser,
} from "../../../firebase/services/firebaseFunction";
import { useNavigate } from "react-router-dom";
import PaystackPop from "@paystack/inline-js";

const Cart = () => {
  const navigate = useNavigate();
  const { userLoggedIn, currentUser } = useAuth();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const publicKey = "pk_test_fac09cd91d0c1c9a991be7b84c70af66ad7128f8";

  // Subscribe to cart (live)
  useEffect(() => {
    if (!userLoggedIn) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeCartForUser(
      (rows) => {
        console.log("CART ITEMS:", rows);
        setItems(rows);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub && unsub();
  }, [userLoggedIn]);

  // Total price
  const total = useMemo(
    () =>
      items.reduce(
        (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
        0
      ),
    [items]
  );

  const dec = async (it) => {
    const next = Number(it.quantity || 1) - 1;
    await updateCartItemQuantity(it.productId, next);
  };
  const inc = async (it) => {
    const next = Number(it.quantity || 1) + 1;
    await updateCartItemQuantity(it.productId, next);
  };
  const setQty = async (it, val) => {
    const n = Math.max(0, Math.floor(Number(val || 0)));
    await updateCartItemQuantity(it.productId, n);
  };
  const removeItem = async (it) => {
    await removeCartItemForUser(it.productId);
  };

  // Paystack handler
  const payNow = () => {
    if (!publicKey) {
      alert("Missing VITE_PAYSTACK_PUBLIC_KEY in your .env");
      return;
    }
    if (total <= 0) return;

    const email = currentUser?.email || "test@example.com";
    const paystack = new PaystackPop();

    paystack.newTransaction({
      key: publicKey,
      email,
      amount: Math.round(Number(total) * 100), // ZAR cents
      currency: "ZAR",
      reference: `ps_${Date.now()}`,
      metadata: {
        cart_count: items.length,
        items: items.map((i) => ({
          id: i.productId,
          name: i.name,
          qty: i.quantity,
          price: i.price,
        })),
      },
      onSuccess: (trx) => {
        console.log("Paystack success:", trx); // verify on your server!
        navigate("/payment", { state: { ref: trx?.reference } });
      },
      onCancel: () => console.log("Payment closed"),
    });
  };

  if (!userLoggedIn) {
    return (
      <div className="cart">
        <Navbar />
        <div className="cart_empty">
          <p>Please log in to view your cart.</p>
          <button className="cart_btn" onClick={() => navigate("/login")}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cart">
      <Navbar />

      <div className="cart_header">
        <h2>Your Cart</h2>
      </div>

      {loading && <p className="muted">Loading cart…</p>}

      {!loading && items.length === 0 && (
        <div className="cart_empty">
          <p>Your cart is empty.</p>
          <button className="cart_btn" onClick={() => navigate("/home")}>
            Browse items
          </button>
        </div>
      )}

      {!loading && items.length > 0 && (
        <>
          <div className="cart_list">
            {items.map((it) => (
              <div className="cart_row" key={it.id}>
                <div className="cart_img">
                  {it.imageUrl ? (
                    <img src={it.imageUrl} alt={it.name || "Item"} />
                  ) : (
                    <div className="cart_noimg">No image</div>
                  )}
                </div>

                <div className="cart_info">
                  <h4 className="cart_name">{it.name}</h4>
                  {it.category && <div className="cart_cat">{it.category}</div>}
                  {it.residence && <div className="cart_res">📍 {it.residence}</div>}
                  <div className="cart_price">R {Number(it.price).toFixed(2)}</div>
                </div>

                <div className="cart_qty">
                  <button className="qty_btn" onClick={() => dec(it)}>-</button>
                  <input
                    type="number"
                    min="0"
                    value={it.quantity}
                    onChange={(e) => setQty(it, e.target.value)}
                  />
                  <button className="qty_btn" onClick={() => inc(it)}>+</button>
                </div>

                <div className="cart_line_total">
                  R {(Number(it.price) * Number(it.quantity || 1)).toFixed(2)}
                </div>

                <div className="cart_actions">
                  <button className="remove_btn" onClick={() => removeItem(it)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart_footer">
            <div className="cart_total">
              <span>Total:</span>
              <strong>R {total.toFixed(2)}</strong>
            </div>

            <button
              className="cart_pay_btn"
              onClick={payNow}
              disabled={total <= 0}
              title={total <= 0 ? "Your cart is empty" : "Proceed to payment"}
            >
              Proceed to payment
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Cart;
