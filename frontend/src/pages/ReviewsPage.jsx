import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { movieAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import './ReviewsPage.css';

const ReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [editFormData, setEditFormData] = useState({
    rating: 0,
    review_text: ''
  });
  const [hoveredRating, setHoveredRating] = useState(0);

  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchMyReviews();
  }, [user, navigate]);

  const fetchMyReviews = async () => {
    try {
      setLoading(true);
      const response = await movieAPI.getMyReviews();
      setReviews(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      setLoading(false);
    }
  };

  const handleEdit = (review) => {
    setEditingReview(review.id);
    setEditFormData({
      rating: review.rating,
      review_text: review.review_text
    });
  };

  const handleCancelEdit = () => {
    setEditingReview(null);
    setEditFormData({ rating: 0, review_text: '' });
  };

  const handleSaveEdit = async (reviewId) => {
    try {
      await movieAPI.updateReview(reviewId, editFormData);
      setEditingReview(null);
      fetchMyReviews();
    } catch (error) {
      console.error('Error updating review:', error);
      alert('Failed to update review');
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) {
      return;
    }

    try {
      await movieAPI.deleteReview(reviewId);
      fetchMyReviews();
    } catch (error) {
      console.error('Error deleting review:', error);
      alert('Failed to delete review');
    }
  };

  if (loading) {
    return <div className="loading">Loading your reviews...</div>;
  }

  return (
    <div className="reviews-page-container">
      <div className="reviews-header">
        <h1>My Reviews</h1>
        <p className="reviews-subtitle">
          {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="no-reviews-yet">
          <h2>No reviews yet</h2>
          <p>Start reviewing movies to see them here!</p>
          <button onClick={() => navigate('/')} className="browse-movies-btn">
            Browse Movies
          </button>
        </div>
      ) : (
        <div className="my-reviews-list">
          {reviews.map((review) => (
            <div key={review.id} className="my-review-card">
              <div className="review-movie-info">
                <h3 className="review-movie-title">{review.movie_title}</h3>
                <p className="review-date">
                  Reviewed on {new Date(review.created_at).toLocaleDateString()}
                </p>
              </div>

              {editingReview === review.id ? (
                // Edit Mode
                <div className="edit-review-form">
                  <div className="edit-rating">
                    <label>Rating:</label>
                    <div className="star-rating-edit">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span
                          key={star}
                          className={`star ${star <= (hoveredRating || editFormData.rating) ? 'filled' : ''}`}
                          onClick={() => setEditFormData({ ...editFormData, rating: star })}
                          onMouseEnter={() => setHoveredRating(star)}
                          onMouseLeave={() => setHoveredRating(0)}
                        >
                          ★
                        </span>
                      ))}
                      <span className="rating-value">{editFormData.rating}/5</span>
                    </div>
                  </div>

                  <div className="edit-text">
                    <label>Review:</label>
                    <textarea
                      value={editFormData.review_text}
                      onChange={(e) => setEditFormData({ ...editFormData, review_text: e.target.value })}
                      rows="5"
                      placeholder="Write your review..."
                    />
                    <div className="character-count">
                      {editFormData.review_text.length} / 2000 characters
                    </div>
                  </div>

                  <div className="edit-actions">
                    <button onClick={() => handleSaveEdit(review.id)} className="save-btn">
                      Save Changes
                    </button>
                    <button onClick={handleCancelEdit} className="cancel-btn">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                // View Mode
                <div className="review-content">
                  <div className="review-rating-display">
                    {[...Array(5)].map((_, index) => (
                      <span
                        key={index}
                        className={index < review.rating ? 'star filled' : 'star'}
                      >
                        ★
                      </span>
                    ))}
                    <span className="rating-number">{review.rating}/5</span>
                  </div>

                  <p className="review-text">{review.review_text}</p>

                  <div className="review-actions">
                    <button onClick={() => handleEdit(review)} className="edit-btn">
                      ✏️ Edit
                    </button>
                    <button onClick={() => handleDelete(review.id)} className="delete-btn">
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsPage;
