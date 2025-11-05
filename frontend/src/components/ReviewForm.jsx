import React, { useState } from 'react';
import { movieAPI } from '../services/api';
import './ReviewForm.css';

const ReviewForm = ({ movieId, movieTitle, onReviewSubmitted }) => {
  const [formData, setFormData] = useState({
    movie_id: movieId || '',
    movie_title: movieTitle || '',
    rating: 0,
    review_text: ''
  });

  const [errors, setErrors] = useState({});
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const validateForm = () => {
    const newErrors = {};

    if (!formData.movie_title.trim()) {
      newErrors.movie_title = 'Movie name is required';
    }

    if (formData.rating < 1 || formData.rating > 5) {
      newErrors.rating = 'Please select a rating between 1 and 5';
    }

    if (formData.review_text.trim().length < 10) {
      newErrors.review_text = 'Review must be at least 10 characters long';
    } else if (formData.review_text.length > 2000) {
      newErrors.review_text = 'Review must not exceed 2000 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage('');

    try {
      const payload = {
        ...formData,
        movie_id: String(formData.movie_id || movieId || '').trim(),
        movie_title: String(formData.movie_title || movieTitle || '').trim(),
      };
      const response = await movieAPI.createReview(payload);
      
      setSuccessMessage('Review submitted successfully!');
      
      setFormData({
        movie_id: '',
        movie_title: '',
        rating: 0,
        review_text: ''
      });

      if (onReviewSubmitted) {
        setTimeout(() => onReviewSubmitted(response.data), 1500);
      }

    } catch (error) {
      const apiError = error?.response?.data?.error || (error?.response?.data?.errors?.non_field_errors && error.response.data.errors.non_field_errors[0]);
      if (apiError) {
        setErrors({ submit: apiError });
      } else if (error.response && error.response.data.errors) {
        setErrors(error.response.data.errors);
      } else {
        setErrors({ submit: 'Failed to submit review. Please try again.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRatingClick = (rating) => {
    setFormData({ ...formData, rating });
    if (errors.rating) {
      setErrors({ ...errors, rating: '' });
    }
  };

  return (
    <div className="review-form-container">
      <h2>Write a Review</h2>
      
      {successMessage && (
        <div className="success-message">{successMessage}</div>
      )}

      <form onSubmit={handleSubmit} className="review-form">
        
        <div className="form-group">
          <label htmlFor="movie_title">Movie Name *</label>
          <input
            type="text"
            id="movie_title"
            value={formData.movie_title}
            onChange={(e) => setFormData({ ...formData, movie_title: e.target.value })}
            placeholder="Enter movie name"
            className={errors.movie_title ? 'error' : ''}
            disabled={movieTitle}
          />
          {errors.movie_title && (
            <span className="error-message">{errors.movie_title}</span>
          )}
        </div>

        <div className="form-group">
          <label>Rating (1-5) *</label>
          <div className="star-rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <span
                key={star}
                className={`star ${star <= (hoveredRating || formData.rating) ? 'filled' : ''}`}
                onClick={() => handleRatingClick(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
              >
                ★
              </span>
            ))}
          </div>
          {formData.rating > 0 && (
            <span className="rating-value">{formData.rating} / 5</span>
          )}
          {errors.rating && (
            <span className="error-message">{errors.rating}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="review_text">Your Review *</label>
          <textarea
            id="review_text"
            value={formData.review_text}
            onChange={(e) => setFormData({ ...formData, review_text: e.target.value })}
            placeholder="Write your review here (minimum 10 characters)"
            rows="6"
            className={errors.review_text ? 'error' : ''}
          />
          <div className="character-count">
            {formData.review_text.length} / 2000 characters
          </div>
          {errors.review_text && (
            <span className="error-message">{errors.review_text}</span>
          )}
        </div>

        <button 
          type="submit" 
          className="submit-button"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Submitting...' : 'Submit Review'}
        </button>

        {errors.submit && (
          <div className="error-message submit-error">{errors.submit}</div>
        )}
      </form>
    </div>
  );
};

export default ReviewForm;
