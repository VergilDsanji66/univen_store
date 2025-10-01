import React, { useEffect, useRef, useState } from "react";
import "./Navbar.css";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/logo.png";
import { useAuth } from "../../Contexts/authContext/Authication";
import { doSignOut } from "../../../firebase/services/firebaseFunction";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars } from "@fortawesome/free-solid-svg-icons";

const Navbar = () => {
  const navigate = useNavigate();
  const { userLoggedIn } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown on outside click or ESC
  useEffect(() => {
    const onDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onDown);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await doSignOut();
    } catch (e) {
      console.error("Sign out failed:", e);
    } finally {
      setMenuOpen(false);
      navigate("/home", { replace: true });
    }
  };

  return (
    <div className="navbar">
      <img
        src={logo}
        alt="logo"
        className="navbar-logo"
        onClick={() => navigate("/home")}
        style={{ cursor: "pointer" }}
      />

      <ul className="nav-items">
        <li onClick={() => navigate("/home")}>Home</li>
        <li onClick={() => navigate("/favorites")}>Favorites</li>
        <li onClick={() => navigate("/cart")}>Cart</li>
      </ul>

      {!userLoggedIn ? (
        <button onClick={() => navigate("/login")}>Login</button>
      ) : (
        <div className="nav-user" ref={menuRef}>
          <button
            className="nav-menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Open menu"
            title="Menu"
          >
            <FontAwesomeIcon icon={faBars} />
          </button>

          {menuOpen && (
            <div className="nav-plain-dropdown" role="menu" aria-label="Account menu">
              <button
                className="nav-plain-item"
                role="menuitem"
                onClick={() => { setMenuOpen(false); navigate("/profile"); }}
              >
                Profile
              </button>
              <button
                className="nav-plain-item"
                role="menuitem"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Navbar;
