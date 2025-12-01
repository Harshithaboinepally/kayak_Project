import axios from 'axios';

const API_BASE_URL = 'http://localhost:5001/api/admin';
const TRAVELER_API_BASE_URL = 'http://localhost:5001/api/traveler';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const travelerApi = axios.create({
  baseURL: TRAVELER_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Listings APIs (public endpoints)
export const listingsAPI = {
  getAllFlights: () => api.get('/listings/flights'),
  getAllHotels: () => api.get('/listings/hotels'),
  getAllCars: () => api.get('/listings/cars'),
};

// Traveler APIs (user registration, login, bookings)
export const travelerAPI = {
  register: (userData) => travelerApi.post('/register', userData),
  login: (credentials) => travelerApi.post('/login', credentials),
  createBooking: (bookingData) => travelerApi.post('/bookings', bookingData),
  getUserBookings: (userId) => travelerApi.get(`/bookings/${userId}`),
  cancelBooking: (bookingId) => travelerApi.put(`/bookings/${bookingId}/cancel`),
  // Listings access for travelers
  getAllFlights: () => api.get('/listings/flights'),
  getAllHotels: () => api.get('/listings/hotels'),
  getAllCars: () => api.get('/listings/cars'),
};

export default api;
