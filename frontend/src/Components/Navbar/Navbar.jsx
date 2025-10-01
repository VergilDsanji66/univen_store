import React from 'react'
import './Navbar.css'
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.png'

const Navbar = () => {

    const navigate = useNavigate();

  return (
    <div className='navbar'>
        <img src={logo} alt="" />
        <ul className="nav-items">
          <li>Home</li>
          <li>Favorites</li>
          <li>Cart</li>
        </ul>
        <button onClick={()=> navigate('/login')} >Login</button>
    </div>
  )
}

export default Navbar