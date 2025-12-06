const express = require('express');
const router = express.Router();
const listingsController = require('../controllers/listingsController');
const { authenticate, authorize } = require('../middleware/auth');

// Public GET routes (for traveler frontend)
router.get('/flights', listingsController.getAllFlights);
router.get('/hotels', listingsController.getAllHotels);
router.get('/cars', listingsController.getAllCars);
// Public image fetch routes
router.get('/hotel/:id/images', listingsController.getHotelImages);
router.get('/car/:id/images', listingsController.getCarImages);

// Protected POST routes (for admin only)
router.post('/flight', authenticate, authorize('super_admin', 'admin'), listingsController.addFlight);
router.put('/flight/:id', authenticate, authorize('super_admin', 'admin'), listingsController.updateFlight);
router.delete('/flight/:id', authenticate, authorize('super_admin', 'admin'), listingsController.deleteFlight);

router.post('/hotel', authenticate, authorize('super_admin', 'admin'), listingsController.addHotel);
router.put('/hotel/:id', authenticate, authorize('super_admin', 'admin'), listingsController.updateHotel);
router.delete('/hotel/:id', authenticate, authorize('super_admin', 'admin'), listingsController.deleteHotel);

router.post('/car', authenticate, authorize('super_admin', 'admin'), listingsController.addCar);
router.put('/car/:id', authenticate, authorize('super_admin', 'admin'), listingsController.updateCar);
router.delete('/car/:id', authenticate, authorize('super_admin', 'admin'), listingsController.deleteCar);

// Protected image management routes (admin only)
router.post('/hotel/:id/images', authenticate, authorize('super_admin', 'admin'), listingsController.addHotelImage);
router.put('/hotel/:id/images/:imageId', authenticate, authorize('super_admin', 'admin'), listingsController.updateHotelImage);
router.delete('/hotel/:id/images/:imageId', authenticate, authorize('super_admin', 'admin'), listingsController.deleteHotelImage);

router.post('/car/:id/images', authenticate, authorize('super_admin', 'admin'), listingsController.addCarImage);
router.put('/car/:id/images/:imageId', authenticate, authorize('super_admin', 'admin'), listingsController.updateCarImage);
router.delete('/car/:id/images/:imageId', authenticate, authorize('super_admin', 'admin'), listingsController.deleteCarImage);

module.exports = router;
