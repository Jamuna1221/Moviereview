import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const movieAPI = {
  getPopularMovies: (page = 1) => 
    api.get(`/reviews/popular/?page=${page}`),
  
  getTrendingMovies: () => 
    api.get('/reviews/trending/'),
  
  getTopRated: (limit = 20, minCount = 1) =>
    api.get(`/top-rated/?limit=${limit}&min_count=${minCount}`),
  
  searchMovies: (query) => 
    api.get(`/reviews/search/?query=${query}`),
  
  getMovieDetails: (movieId) => 
    api.get(`/reviews/${movieId}/movie_details/`),
  
  createReview: (data) => 
    api.post('/reviews/', data),
  
  getReviews: () => 
    api.get('/reviews/'),
  
  // New endpoints for My Reviews
  getMyReviews: () => 
    api.get('/reviews/my_reviews/'),
  
  updateReview: (reviewId, data) => 
    api.patch(`/reviews/${reviewId}/`, data),
  
  deleteReview: (reviewId) => 
    api.delete(`/reviews/${reviewId}/`),

  // Reactions & Comments
  reactToReview: (reviewId, type) => 
    api.post(`/reviews/${reviewId}/react/`, { type }),
  getReactionCounts: (reviewId) => 
    api.get(`/reviews/${reviewId}/reaction_counts/`),
  getComments: (reviewId) => 
    api.get(`/reviews/${reviewId}/comments/`),
  addComment: (reviewId, data) => 
    api.post(`/reviews/${reviewId}/add_comment/`, data),
  deleteComment: (commentId) => 
    api.delete(`/reviews/comments/${commentId}/`),
};

export const watchlistAPI = {
  list: () => api.get('/watchlist/'),
  add: (data) => api.post('/watchlist/', data),
  remove: (id) => api.delete(`/watchlist/${id}/`),
  setStatus: (id, status) => api.post(`/watchlist/${id}/set_status/`, { status }),
  setProgress: (id, progress) => api.post(`/watchlist/${id}/set_progress/`, { progress }),
  stats: () => api.get('/watchlist/stats/'),
};

export default api;
