import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          🎬 MovieBuzz
        </Link>
        
        <ul className="nav-menu">
          <li className="nav-item">
            <Link to="/" className="nav-link">Home</Link>
          </li>
          <li className="nav-item">
            <Link to="/reviews" className="nav-link">Reviews</Link>
          </li>
          <li className="nav-item">
            <Link to="/trending" className="nav-link">Trending</Link>
          </li>
          <li className="nav-item">
            <Link to="/about" className="nav-link">About Us</Link>
          </li>
        </ul>

        <div className="nav-auth">
          {user ? (
            <>
              <Link to="/profile" className="auth-link">Hello, {user.username}!</Link>
              <button onClick={logout} className="auth-link logout-btn">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="auth-link login-btn">Login</Link>
              <Link to="/signup" className="auth-link signup-btn">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
