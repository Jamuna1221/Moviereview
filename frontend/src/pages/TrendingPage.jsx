import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { movieAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import ReviewForm from '../components/ReviewForm';
import MovieCard from '../components/MovieCard';
import './TrendingPage.css';
import './Home.css';

const TrendingPage = () => {
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [timePeriod, setTimePeriod] = useState('week'); // day, week

  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTrendingMovies();
    fetchTopRated();
  }, [timePeriod]);

  const fetchTrendingMovies = async () => {
    try {
      setLoading(true);
      const response = await movieAPI.getTrendingMovies();
      const results = response.data.results || [];
      // Sort client-side as well (defensive) by our user avg desc, then count
      results.sort((a,b) => {
        const aHas = (a.user_rating_avg ?? null) !== null && (a.user_rating_count||0) > 0;
        const bHas = (b.user_rating_avg ?? null) !== null && (b.user_rating_count||0) > 0;
        if (aHas !== bHas) return aHas ? -1 : 1;
        const d = (b.user_rating_avg||0) - (a.user_rating_avg||0);
        if (d !== 0) return d;
        return (b.user_rating_count||0) - (a.user_rating_count||0);
      });
      setTrendingMovies(results);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching trending movies:', error);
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

  const handleMovieClick = (movie) => {
    navigate(`/movie/${movie.id}`);
  };

  const handleRateClick = (e, movie) => {
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    setSelectedMovie(movie);
    setShowReviewForm(true);
  };

  const handleCardRateClick = (movie) => {
    if (!user) {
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
    return <div className="loading">Loading trending movies...</div>;
  }

  const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";

  return (
    <div className="trending-page">
      {/* Top Rated Section (from Home) */}
      <div className="movies-section" style={{paddingTop: '30px'}}>
        <h2 className="section-title">Top Rated on MovieBuzz</h2>
        {topRated.length === 0 ? (
          <div className="no-results"><p>No rated movies yet. Be the first to review!</p></div>
        ) : (
          <div className="movies-grid">
            {topRated.map((movie) => (
              <MovieCard key={`tr-top-${movie.id}`} movie={movie} onRateClick={handleCardRateClick} />
            ))}
          </div>
        )}
      </div>

      {/* Hero Section */}
      <div className="trending-hero">
        <h1>🔥 Trending Movies</h1>
        <p className="trending-subtitle">
          Discover what's hot right now in the world of cinema
        </p>
        
        {/* Time Period Filter */}
        <div className="time-period-filter">
         
          <button
            className={timePeriod === 'week' ? 'active' : ''}
            onClick={() => setTimePeriod('week')}
          >
            This Week
          </button>
        </div>
      </div>

      {/* Trending Stats */}
      <div className="trending-stats">
        <div className="stat-card">
          <div className="stat-icon">🎬</div>
          <div className="stat-number">{trendingMovies.length}</div>
          <div className="stat-label">Trending Movies</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔥</div>
          <div className="stat-number">
            {(() => {
              const list = trendingMovies.filter(m => m.popularity != null);
              if (list.length === 0) return '0';
              const sum = list.reduce((acc, m) => acc + Number(m.popularity || 0), 0);
              return (sum / list.length).toFixed(0);
            })()}
          </div>
          <div className="stat-label">Avg Popularity</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-number">
            {(trendingMovies.reduce((acc, m) => acc + (m.vote_count || 0), 0) / 1000).toFixed(0)}K
          </div>
          <div className="stat-label">Total Votes</div>
        </div>
      </div>

      {/* Review Form Modal */}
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

      {/* Trending Movies Grid */}
      <div className="trending-grid">
        {trendingMovies.map((movie, index) => (
          <div 
            key={movie.id} 
            className="trending-movie-card"
            onClick={() => handleMovieClick(movie)}
          >
            <div className="trending-rank">#{index + 1}</div>
            
            <div className="movie-poster-trending">
              <img 
                src={movie.poster_path ? `${IMAGE_BASE_URL}${movie.poster_path}` : 'https://via.placeholder.com/500x750?text=No+Image'} 
                alt={movie.title}
              />
              <div className="trending-overlay">
                <button 
                  className="quick-rate-btn"
                  onClick={(e) => handleRateClick(e, movie)}
                >
                  ⭐ Rate Now
                </button>
                <button 
                  className="view-details-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMovieClick(movie);
                  }}
                >
                  👁️ View Details
                </button>
              </div>
            </div>

            <div className="trending-movie-info">
              <h3 className="trending-movie-title">{movie.title}</h3>
              
              <div className="trending-movie-meta">
                <div className="meta-item">
                  <span className="meta-icon">📅</span>
                  <span className="meta-value">{movie.release_date?.substring(0, 4)}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-icon">🔥</span>
                  <span className="meta-value">{movie.popularity?.toFixed(0)}</span>
                </div>
              </div>

              <p className="trending-overview">
                {movie.overview ? `${movie.overview.substring(0, 120)}...` : 'No description available'}
              </p>
            </div>
          </div>
        ))}
      </div>

      {trendingMovies.length === 0 && (
        <div className="no-trending">
          <h2>No trending movies found</h2>
          <p>Check back later for updates!</p>
        </div>
      )}
    </div>
  );
};

export default TrendingPage;
