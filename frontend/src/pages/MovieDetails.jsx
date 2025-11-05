import React, { useState, useEffect, useCallback, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';  // Add useNavigate here
import { movieAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';  // Add this
import ReviewForm from '../components/ReviewForm';
import './MovieDetails.css';
import { watchlistAPI } from '../services/api';

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();  // Now this will work
  const { user } = useContext(AuthContext);  // Add this
  
  const [movie, setMovie] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);

  const updateReviewInState = (id, patch) => {
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const toggleReaction = async (reviewId, type) => {
    if (!user) { navigate('/login'); return; }
    try {
      const res = await movieAPI.reactToReview(reviewId, type);
      updateReviewInState(reviewId, { reaction_counts: res.data.counts });
    } catch (e) { console.error(e); }
  };

  const toggleComments = async (review) => {
    const nextOpen = !review.showComments;
    updateReviewInState(review.id, { showComments: nextOpen });
    if (nextOpen && (!review.comments || review.comments.length === 0)) {
      try {
        const res = await movieAPI.getComments(review.id);
        updateReviewInState(review.id, { comments: res.data });
      } catch (e) { console.error(e); }
    }
  };

  const submitComment = async (review, parentId=null) => {
    if (!user) { navigate('/login'); return; }
    const text = parentId ? review.replyText : review.commentText;
    if (!text || text.trim().length === 0) return;
    try {
      await movieAPI.addComment(review.id, { comment_text: text, parent_comment: parentId });
      const ref = await movieAPI.getComments(review.id);
      updateReviewInState(review.id, { comments: ref.data, commentText: '', replyText: '', replyTo: null, comments_count: (review.comments_count||0)+1 });
    } catch (e) { console.error(e); }
  };

  const addToWatchlist = async () => {
    if (!user) { navigate('/login'); return; }
    try {
      await watchlistAPI.add({ movie_id: id, movie_title: movie?.title || movie?.name });
      alert('Added to watchlist');
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to add');
    }
  };

  // Use useCallback to memoize the function
  const fetchMovieDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await movieAPI.getMovieDetails(id);
      setMovie(response.data);
      const withUi = (response.data.user_reviews || []).map((r) => ({
        ...r,
        showComments: false,
        comments: [],
        commentText: '',
        replyText: '',
        replyTo: null,
      }));
      setReviews(withUi);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching movie details:', error);
      setLoading(false);
    }
  }, [id]); // Only recreate when id changes

  useEffect(() => {
    fetchMovieDetails();
  }, [fetchMovieDetails]); // Now fetchMovieDetails is a dependency

  const handleReviewSubmitted = () => {
    setShowReviewForm(false);
    fetchMovieDetails(); // Refresh to show new review
  };

  if (loading) {
    return <div className="loading">Loading movie details...</div>;
  }

  if (!movie) {
    return <div className="error">Movie not found</div>;
  }

  const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";
  const BACKDROP_URL = "https://image.tmdb.org/t/p/original";
  const posterUrl = movie.poster_path ? `${IMAGE_BASE_URL}${movie.poster_path}` : null;
  const backdropUrl = movie.backdrop_path ? `${BACKDROP_URL}${movie.backdrop_path}` : null;

  return (
    <div className="movie-details-page">
      {/* Hero Section with Backdrop */}
      <div 
        className="movie-hero" 
        style={{ backgroundImage: backdropUrl ? `url(${backdropUrl})` : 'none' }}
      >
        <div className="hero-overlay">
          <div className="hero-content">
            <div className="movie-poster-large">
              {posterUrl && <img src={posterUrl} alt={movie.title} />}
            </div>
            <div className="movie-info-main">
              <h1 className="movie-title-large">{movie.title}</h1>
              <div className="movie-meta-info">
                <span className="release-date">
                  📅 {movie.release_date}
                </span>
                <span className="runtime">
                  ⏱️ {movie.runtime} min
                </span>
                {(() => {
                  const hasUserAvg = (movie.user_rating_count || 0) > 0 && movie.user_rating_avg != null;
                  const value = hasUserAvg ? movie.user_rating_avg : movie.vote_average;
                  const denom = hasUserAvg ? 5 : 10;
                  return (
                    <span className="rating-badge">
                      ⭐ {Number(value ?? 0).toFixed(1)}/{denom}
                    </span>
                  );
                })()}
              </div>
              <div className="genres">
                {movie.genres?.map((genre) => (
                  <span key={genre.id} className="genre-tag">
                    {genre.name}
                  </span>
                ))}
              </div>
              <p className="tagline">{movie.tagline}</p>
              <p className="overview">{movie.overview}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  className="write-review-btn"
                  onClick={() => {
                    if (!user) {
                      navigate('/login');
                      return;
                    }
                    setShowReviewForm(!showReviewForm);
                  }}
                >
                  ✍️ Write a Review
                </button>
                <button className="write-review-btn" onClick={addToWatchlist}>
                  + Watchlist
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Review Form */}
      {showReviewForm && (
        <div className="review-form-section">
          <ReviewForm
            movieId={id}
            movieTitle={movie.title}
            onReviewSubmitted={handleReviewSubmitted}
          />
        </div>
      )}

      {/* Reviews Section */}
      <div className="reviews-section">
        <h2>User Reviews ({reviews.length})</h2>
        
        {reviews.length === 0 ? (
          <div className="no-reviews">
            <p>No reviews yet. Be the first to review this movie!</p>
          </div>
        ) : (
          <div className="reviews-list">
            {reviews.map((review) => (
              <div key={review.id} className="review-card">
                <div className="review-header">
                  <div className="reviewer-info">
                    <div className="reviewer-avatar">
                      {review.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="reviewer-name">{review.username}</h4>
                      <p className="review-date">
                        {new Date(review.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="review-rating">
                    {[...Array(5)].map((_, index) => (
                      <span 
                        key={index} 
                        className={index < review.rating ? 'star filled' : 'star'}
                      >
                        ★
                      </span>
                    ))}
                    <span className="rating-text">{review.rating}/5</span>
                  </div>
                </div>
                <div className="review-body">
                  <p>{review.review_text}</p>
                </div>

                <div className="review-actions" style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                  <button className="auth-button" onClick={() => toggleReaction(review.id,'like')}>👍 {review.reaction_counts?.like || 0}</button>
                  <button className="auth-button" onClick={() => toggleReaction(review.id,'helpful')}>🧠 {review.reaction_counts?.helpful || 0}</button>
                  <button className="auth-button" onClick={() => toggleReaction(review.id,'funny')}>😂 {review.reaction_counts?.funny || 0}</button>
                  <button className="auth-button" onClick={() => toggleComments(review)}>
                    💬 Comments ({review.comments_count || 0})
                  </button>
                </div>

                {review.showComments && (
                  <div className="comments" style={{ marginTop: 12 }}>
                    <div style={{ display:'flex', gap:8, marginBottom:8 }}>
                      <input
                        style={{ flex:1, padding:8, borderRadius:8, border:'1px solid #ddd' }}
                        placeholder="Write a comment..."
                        value={review.commentText || ''}
                        onChange={(e)=>updateReviewInState(review.id,{ commentText: e.target.value })}
                      />
                      <button className="auth-button" onClick={()=>submitComment(review,null)}>Post</button>
                    </div>
                    {(review.comments||[]).map((c)=> (
                      <div key={c.id} style={{ padding:'8px 8px', borderBottom:'1px solid #eee', marginLeft: c.parent_comment ? 16 : 0, background:'#ffffff', borderRadius:6 }}>
                        <div style={{ fontWeight:600, color:'#111', background:'transparent' }}>{c.username} <span style={{ color:'#666', fontWeight:400, marginLeft:6 }}>{new Date(c.created_at).toLocaleDateString()}</span></div>
                        <div style={{ margin:'4px 0 6px', color:'#222' }}>{c.comment_text}</div>
                        <div style={{ display:'flex', gap:8 }}>
                          <button className="auth-button" onClick={()=> updateReviewInState(review.id,{ replyTo: c.id, replyText: `@${c.username} ` })}>Reply</button>
                          {user && user.username === c.username && (
                            <button className="auth-button" onClick={async ()=>{ await movieAPI.deleteComment(c.id); const ref = await movieAPI.getComments(review.id); updateReviewInState(review.id, { comments: ref.data }); }}>Delete</button>
                          )}
                        </div>
                        {review.replyTo === c.id && (
                          <div style={{ display:'flex', gap:8, marginTop:6 }}>
                            <input
                              style={{ flex:1, padding:8, borderRadius:8, border:'1px solid #ddd' }}
                              placeholder={`Reply to ${c.username}`}
                              value={review.replyText || ''}
                              onChange={(e)=>updateReviewInState(review.id,{ replyText: e.target.value })}
                            />
                            <button className="auth-button" onClick={()=>submitComment(review, c.id)}>Send</button>
                          </div>
                        )}
                        {(c.replies||[]).map((r)=> (
                          <div key={r.id} style={{ marginLeft:16, padding:'8px', borderLeft:'3px solid #7c3aed', background:'#f8f8ff', borderRadius:6 }}>
                            <div style={{ fontWeight:600, color:'#111' }}>{r.username} <span style={{ color:'#666', fontWeight:400, marginLeft:6 }}>{new Date(r.created_at).toLocaleDateString()}</span></div>
                            <div style={{ color:'#222' }}>{r.comment_text}</div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MovieDetails;
