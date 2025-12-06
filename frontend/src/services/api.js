import axios from 'axios';

const API_BASE_URL = 'http://localhost:5001/api/admin';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('adminToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  verifyToken: () => api.get('/auth/verify'),
};

// Listings APIs
export const listingsAPI = {
  addFlight: (data) => api.post('/listings/flight', data),
  updateFlight: (id, data) => api.put(`/listings/flight/${id}`, data),
  deleteFlight: (id) => api.delete(`/listings/flight/${id}`),
  addHotel: (data) => api.post('/listings/hotel', data),
  updateHotel: (id, data) => api.put(`/listings/hotel/${id}`, data),
  deleteHotel: (id) => api.delete(`/listings/hotel/${id}`),
  addCar: (data) => api.post('/listings/car', data),
  updateCar: (id, data) => api.put(`/listings/car/${id}`, data),
  deleteCar: (id) => api.delete(`/listings/car/${id}`),
  getAllFlights: () => api.get('/listings/flights'),
  getAllHotels: () => api.get('/listings/hotels'),
  getAllCars: () => api.get('/listings/cars'),
  search: (type, keyword) => api.get(`/listings/search?type=${type}&keyword=${keyword}`),
  // Image management (Mongo-backed)
  getHotelImages: (hotelId) => api.get(`/listings/hotel/${hotelId}/images`),
  addHotelImage: (hotelId, payload) => api.post(`/listings/hotel/${hotelId}/images`, payload),
  updateHotelImage: (hotelId, imageId, payload) => api.put(`/listings/hotel/${hotelId}/images/${imageId}`, payload),
  deleteHotelImage: (hotelId, imageId) => api.delete(`/listings/hotel/${hotelId}/images/${imageId}`),
  getCarImages: (carId) => api.get(`/listings/car/${carId}/images`),
  addCarImage: (carId, payload) => api.post(`/listings/car/${carId}/images`, payload),
  updateCarImage: (carId, imageId, payload) => api.put(`/listings/car/${carId}/images/${imageId}`, payload),
  deleteCarImage: (carId, imageId) => api.delete(`/listings/car/${carId}/images/${imageId}`),
};

// Users APIs
export const usersAPI = {
  getAll: (page = 1, limit = 50, search = '') => 
    api.get(`/users?page=${page}&limit=${limit}${search ? `&search=${search}` : ''}`),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

// Billing APIs
export const billingAPI = {
  getAll: (page = 1, limit = 50) => api.get(`/billing?page=${page}&limit=${limit}`),
  getById: (id) => api.get(`/billing/${id}`),
  search: (params) => api.get('/billing/search', { params }),
  getStats: (year) => api.get(`/billing/stats?year=${year}`),
};

// Analytics APIs
export const analyticsAPI = {
  topProperties: (year) => api.get(`/analytics/revenue/top-properties?year=${year}`),
  cityRevenue: (year) => api.get(`/analytics/revenue/by-city?year=${year}`),
  topProviders: (year, month) => api.get(`/analytics/providers/top-performers?year=${year}&month=${month}`),
  pageClicks: (startDate, endDate) => api.get(`/analytics/page-clicks?startDate=${startDate}&endDate=${endDate}`),
  listingClicks: (type) => api.get(`/analytics/listing-clicks?type=${type}`),
  userTracking: (params) => api.get('/analytics/user-tracking', { params }),
};

export default api;
