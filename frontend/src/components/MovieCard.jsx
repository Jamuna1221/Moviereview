import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './MovieCard.css';
import { AuthContext } from '../context/AuthContext';
import { watchlistAPI } from '../services/api';

const MovieCard = ({ movie, onRateClick }) => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";
  const posterUrl = movie.poster_path 
    ? `${IMAGE_BASE_URL}${movie.poster_path}` 
    : 'https://via.placeholder.com/500x750?text=No+Image';

  const handleCardClick = () => {
    navigate(`/movie/${movie.id}`);
  };

  const handleRateClick = (e) => {
    e.stopPropagation(); // Prevent card click
    if (onRateClick) {
      onRateClick(movie);
    }
  };

  const addToWatchlist = async (e) => {
    e.stopPropagation();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    try {
      await watchlistAPI.add({ movie_id: movie.id, movie_title: movie.title || movie.name });
      alert('Added to watchlist');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add');
    }
  };

  return (
    <div className="movie-card" onClick={handleCardClick}>
      <div className="movie-poster">
        <img src={posterUrl} alt={movie.title} />
        <div className="movie-overlay">
          <div style={{ display: 'flex', gap: 8 }}>
            <button 
              className="rate-button"
              onClick={handleRateClick}
            >
              Rate & Review
            </button>
            <button className="rate-button" onClick={addToWatchlist}>
              + Watchlist
            </button>
          </div>
        </div>
      </div>
      
      <div className="movie-info">
        <h3 className="movie-title">{movie.title}</h3>
        <div className="movie-meta">
          <span className="release-year">
            {movie.release_date?.substring(0, 4) || 'N/A'}
          </span>
          {movie.user_rating_count > 0 && (
            <span className="rating">⭐ {Number(movie.user_rating_avg).toFixed(1)}</span>
          )}
        </div>
        <p className="movie-overview">
          {movie.overview ? 
            `${movie.overview.substring(0, 100)}...` : 
            'No description available'}
        </p>
      </div>
    </div>
  );
};

export default MovieCard;
