import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { movieAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import MovieCard from '../components/MovieCard';
import ReviewForm from '../components/ReviewForm';
import './Home.css';

const Home = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [topRated, setTopRated] = useState([]);

  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPopularMovies();
    fetchTopRated();
  }, []);

  const fetchPopularMovies = async () => {
    try {
      setLoading(true);
      const response = await movieAPI.getPopularMovies();
      setMovies(response.data.results || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching movies:', error);
      setLoading(false);
    }
  };

  const fetchTopRated = async () => {
    try {
      const res = await movieAPI.getTopRated(12, 1);
      setTopRated(res.data.results || []);
    } catch (e) {
      console.error('Error fetching top rated:', e);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchPopularMovies();
      return;
    }

    setLoading(true);
    try {
      const response = await movieAPI.searchMovies(searchQuery);
      setMovies(response.data.results || []);
      setLoading(false);
    } catch (error) {
      console.error('Error searching movies:', error);
      setLoading(false);
    }
  };

  const handleRateClick = (movie) => {
    if (!user) {
      // Redirect to login if not authenticated
      navigate('/login');
      return;
    }
    setSelectedMovie(movie);
    setShowReviewForm(true);
  };

  const handleReviewSubmitted = () => {
    setShowReviewForm(false);
    setSelectedMovie(null);
  };

  if (loading) {
    return <div className="loading">Loading movies...</div>;
  }

  return (
    <div className="home-container">
      <div className="search-section">
        <h2>Discover Movies</h2>
        <form onSubmit={handleSearch} className="search-form-simple">
          <input
            type="text"
            placeholder="Search for movies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input-simple"
          />
          <button type="submit" className="search-button-simple">Search</button>
          {searchQuery && (
            <button 
              type="button" 
              className="clear-button-simple"
              onClick={() => {
                setSearchQuery('');
                fetchPopularMovies();
              }}
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {showReviewForm && selectedMovie && user && (
        <div className="modal-overlay" onClick={() => setShowReviewForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="close-button"
              onClick={() => setShowReviewForm(false)}
            >
              ×
            </button>
            <ReviewForm
              movieId={selectedMovie.id.toString()}
              movieTitle={selectedMovie.title}
              onReviewSubmitted={handleReviewSubmitted}
            />
          </div>
        </div>
      )}

      <div className="movies-section">
        <h2 className="section-title">
          {searchQuery ? `Search Results for "${searchQuery}"` : 'Popular Movies'}
        </h2>
        
        {movies.length === 0 ? (
          <div className="no-results">
            <p>No movies found. Try a different search term.</p>
          </div>
        ) : (
          <div className="movies-grid">
            {movies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onRateClick={handleRateClick}
              />
            ))}
          </div>
        )}
      </div>

      <div className="movies-section">
        <h2 className="section-title">Top Rated on MovieBuzz</h2>
        {topRated.length === 0 ? (
          <div className="no-results"><p>No rated movies yet. Be the first to review!</p></div>
        ) : (
          <div className="movies-grid">
            {topRated.map((movie) => (
              <MovieCard key={`top-${movie.id}`} movie={movie} onRateClick={handleRateClick} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
