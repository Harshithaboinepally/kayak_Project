import React, { useState, useEffect, useRef } from 'react';
import {
  Container,
  Paper,
  Tabs,
  Tab,
  Box,
  TextField,
  Button,
  Grid,
  Typography,
  Alert,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Divider,
} from '@mui/material';
import { Flight, Hotel, DirectionsCar, Delete, Visibility, Refresh, Edit } from '@mui/icons-material';
import { listingsAPI } from '../services/api';

// Component to show car image thumbnails
const CarImageThumbnails = ({ carId, refreshKey }) => {
  const [images, setImages] = useState([]);
  
  useEffect(() => {
    const fetchImages = async () => {
      try {
        const res = await listingsAPI.getCarImages(carId);
        setImages(res.data.data || []);
      } catch (err) {
        console.error('Failed to load car images:', err);
      }
    };
    if (carId) fetchImages();
  }, [carId, refreshKey]);
  
  if (images.length === 0) {
    return <Typography variant="caption" color="text.secondary">No images</Typography>;
  }
  
  return (
    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
      {images.slice(0, 3).map((img, idx) => (
        <img 
          key={img._id || idx} 
          src={img.url} 
          alt={img.caption || 'Car'} 
          style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }}
        />
      ))}
      {images.length > 3 && (
        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
          +{images.length - 3}
        </Typography>
      )}
    </Box>
  );
};

// Component to show hotel image thumbnails
const HotelImageThumbnails = ({ hotelId, refreshKey }) => {
  const [images, setImages] = useState([]);
  useEffect(() => {
    const fetchImages = async () => {
      try {
        const res = await listingsAPI.getHotelImages(hotelId);
        setImages(res.data.data || []);
      } catch (e) {
        // noop
      }
    };
    if (hotelId) fetchImages();
  }, [hotelId, refreshKey]);
  if (!images.length) return <Typography variant="caption" color="text.secondary">No images</Typography>;
  return (
    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
      {images.slice(0,3).map((img, idx) => (
        <img key={img._id || idx} src={img.url} alt={img.caption || 'Hotel'} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} />
      ))}
      {images.length > 3 && (
        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>+{images.length-3}</Typography>
      )}
    </Box>
  );
};

const Listings = () => {
  const [tab, setTab] = useState(0);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  
  // Lists
  const [flights, setFlights] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [cars, setCars] = useState([]);
  // Local image files to upload on create
  const [hotelImageFiles, setHotelImageFiles] = useState([]);
  const [carImageFiles, setCarImageFiles] = useState([]);
  
  // Edit mode state
  const [editingCar, setEditingCar] = useState(null);
  const [editingHotel, setEditingHotel] = useState(null);
  const [editingFlight, setEditingFlight] = useState(null);
  // Thumbnails refresh key
  const [imagesRefreshKey, setImagesRefreshKey] = useState(0);

  // Flight Form
  const [flightData, setFlightData] = useState({
    flight_id: '',
    airline_name: '',
    departure_airport: '',
    arrival_airport: '',
    departure_datetime: '',
    arrival_datetime: '',
    duration: '',
    flight_class: 'Economy',
    ticket_price: '',
    total_seats: '',
    available_seats: '',
  });

  // Hotel Form
  const [hotelData, setHotelData] = useState({
    hotel_id: '',
    hotel_name: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    star_rating: '',
    total_rooms: '',
    available_rooms: '',
    room_type: '',
    price_per_night: '',
    amenities: '',
  });

  // Car Form
  const [carData, setCarData] = useState({
    car_id: '',
    car_type: '',
    company_name: '',
    model: '',
    year: '',
    transmission_type: 'Automatic',
    seats: '',
    daily_rental_price: '',
    availability_status: 'AVAILABLE',
    city: '',
    state: '',
  });

  // Image management state (Mongo-backed)
  const [hotelImageForm, setHotelImageForm] = useState({ hotel_id: '', url: '', type: 'exterior', caption: '', is_primary: false });
  const [hotelImages, setHotelImages] = useState([]);
  const [carImageForm, setCarImageForm] = useState({ car_id: '', url: '', type: 'exterior', caption: '' });
  const [carImages, setCarImages] = useState([]);
  const [editingHotelImage, setEditingHotelImage] = useState(null); // {_id,url,type,caption,is_primary}
  const [editingCarImage, setEditingCarImage] = useState(null); // {_id,url,type,caption}
  const hotelImagesRef = useRef(null);
  const carImagesRef = useRef(null);

  useEffect(() => {
    loadListings();
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(loadListings, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadListings = async () => {
    try {
      // Fetch from backend API
      const [flightsRes, hotelsRes, carsRes] = await Promise.all([
        listingsAPI.getAllFlights(),
        listingsAPI.getAllHotels(),
        listingsAPI.getAllCars()
      ]);

      if (flightsRes.data.success) {
        setFlights(flightsRes.data.data || []);
      }
      if (hotelsRes.data.success) {
        setHotels(hotelsRes.data.data || []);
      }
      if (carsRes.data.success) {
        setCars(carsRes.data.data || []);
      }
    } catch (error) {
      console.error('Error loading listings:', error);
      setError('Failed to load listings from backend');
    }
  };

  const handleFlightSubmit = async (e) => {
    e.preventDefault();
    try {
      // Call backend API
      await listingsAPI.addFlight(flightData);
      
      setSuccess('Flight added successfully! It will now appear on the traveler site.');
      setError('');
      setFlightData({
        flight_id: '',
        airline_name: '',
        departure_airport: '',
        arrival_airport: '',
        departure_datetime: '',
        arrival_datetime: '',
        duration: '',
        flight_class: 'Economy',
        ticket_price: '',
        total_seats: '',
        available_seats: '',
      });
      loadListings();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to add flight');
      setSuccess('');
    }
  };

  const startEditFlight = (f) => {
    setEditingFlight(f);
    setFlightData({
      flight_id: f.flight_id,
      airline_name: f.airline_name,
      departure_airport: f.departure_airport,
      arrival_airport: f.arrival_airport,
      departure_datetime: f.departure_datetime ? new Date(f.departure_datetime).toISOString().slice(0,16) : '',
      arrival_datetime: f.arrival_datetime ? new Date(f.arrival_datetime).toISOString().slice(0,16) : '',
      duration: f.duration || '',
      flight_class: f.flight_class || 'Economy',
      ticket_price: f.ticket_price || '',
      total_seats: f.total_seats || '',
      available_seats: f.available_seats || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditFlight = () => {
    setEditingFlight(null);
    setFlightData({
      flight_id: '', airline_name: '', departure_airport: '', arrival_airport: '',
      departure_datetime: '', arrival_datetime: '', duration: '', flight_class: 'Economy',
      ticket_price: '', total_seats: '', available_seats: '',
    });
  };

  const handleFlightUpdate = async (e) => {
    e.preventDefault();
    try {
      await listingsAPI.updateFlight(editingFlight.flight_id, {
        airline_name: flightData.airline_name,
        departure_airport: flightData.departure_airport,
        arrival_airport: flightData.arrival_airport,
        departure_datetime: flightData.departure_datetime,
        arrival_datetime: flightData.arrival_datetime,
        duration: flightData.duration,
        flight_class: flightData.flight_class,
        ticket_price: flightData.ticket_price,
        total_seats: flightData.total_seats,
        available_seats: flightData.available_seats,
      });
      setSuccess('Flight updated successfully!');
      setError('');
      cancelEditFlight();
      loadListings();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update flight');
      setSuccess('');
    }
  };

  const handleHotelSubmit = async (e) => {
    e.preventDefault();
    try {
      const hotelPayload = {
        ...hotelData,
        amenities: hotelData.amenities.split(',').map((a) => a.trim()),
      };
      
      // Call backend API
      await listingsAPI.addHotel(hotelPayload);
      // Best-effort: upload selected local files as data URLs
      if (hotelImageFiles.length && hotelPayload.hotel_id) {
        try {
          const toDataUrl = (file) => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const dataUrls = await Promise.all(Array.from(hotelImageFiles).map(toDataUrl));
          await Promise.all(dataUrls.map(url => listingsAPI.addHotelImage(hotelPayload.hotel_id, { url, type: 'exterior', caption: '' })));
        } catch (_) { /* non-fatal */ }
      }
      
      setSuccess('Hotel added successfully! It will now appear on the traveler site.');
      setError('');
      setHotelData({
        hotel_id: '',
        hotel_name: '',
        address: '',
        city: '',
        state: '',
        zip_code: '',
        star_rating: '',
        total_rooms: '',
        available_rooms: '',
        room_type: '',
        price_per_night: '',
        amenities: '',
      });
      setHotelImageFiles([]);
      setImagesRefreshKey((k)=>k+1);
      loadListings();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to add hotel');
      setSuccess('');
    }
  };

  const startEditHotel = (h) => {
    setEditingHotel(h);
    setHotelData({
      hotel_id: h.hotel_id,
      hotel_name: h.hotel_name,
      address: h.address,
      city: h.city,
      state: h.state,
      zip_code: h.zip_code || '',
      star_rating: h.star_rating || '',
      total_rooms: h.total_rooms || '',
      available_rooms: h.available_rooms || '',
      room_type: h.room_type || '',
      price_per_night: h.price_per_night || '',
      amenities: Array.isArray(h.amenities) ? h.amenities.join(', ') : (h.amenities || ''),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditHotel = () => {
    setEditingHotel(null);
    setHotelData({
      hotel_id: '', hotel_name: '', address: '', city: '', state: '', zip_code: '',
      star_rating: '', total_rooms: '', available_rooms: '', room_type: '', price_per_night: '', amenities: '',
    });
  };

  const handleHotelUpdate = async (e) => {
    e.preventDefault();
    try {
      await listingsAPI.updateHotel(editingHotel.hotel_id, {
        hotel_name: hotelData.hotel_name,
        address: hotelData.address,
        city: hotelData.city,
        state: hotelData.state,
        zip_code: hotelData.zip_code,
        star_rating: hotelData.star_rating,
        total_rooms: hotelData.total_rooms,
        available_rooms: hotelData.available_rooms,
        room_type: hotelData.room_type,
        price_per_night: hotelData.price_per_night,
        amenities: hotelData.amenities.split(',').map((a)=>a.trim()).filter(Boolean),
      });

      if (hotelImageFiles && hotelImageFiles.length) {
        const toDataUrl = (file) => new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const dataUrls = await Promise.all(Array.from(hotelImageFiles).map(toDataUrl));
        await Promise.all(dataUrls.map(url => listingsAPI.addHotelImage(editingHotel.hotel_id, { url, type: 'exterior', caption: '' })));
      }

      setSuccess('Hotel updated successfully!');
      setError('');
      setHotelImageFiles([]);
      setImagesRefreshKey((k)=>k+1);
      cancelEditHotel();
      loadListings();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update hotel');
      setSuccess('');
    }
  };

  const handleCarSubmit = async (e) => {
    e.preventDefault();
    try {
      // Call backend API
      await listingsAPI.addCar(carData);
      // Best-effort: upload selected local files as data URLs
      if (carImageFiles.length && carData.car_id) {
        try {
          const toDataUrl = (file) => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const dataUrls = await Promise.all(Array.from(carImageFiles).map(toDataUrl));
          await Promise.all(dataUrls.map(url => listingsAPI.addCarImage(carData.car_id, { url, type: 'exterior', caption: '' })));
        } catch (_) { /* non-fatal */ }
      }
      
      setSuccess('Car added successfully! It will now appear on the traveler site.');
      setError('');
      setCarData({
        car_id: '',
        car_type: '',
        company_name: '',
        model: '',
        year: '',
        transmission_type: 'Automatic',
        seats: '',
        daily_rental_price: '',
        availability_status: 'AVAILABLE',
        city: '',
        state: '',
      });
      setCarImageFiles([]);
      loadListings();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to add car');
      setSuccess('');
    }
  };

  const handleDeleteFlight = async (id) => {
    if (window.confirm('Delete this flight? This will remove it from the traveler site.')) {
      try {
        await listingsAPI.deleteFlight(id);
        setSuccess('Flight deleted successfully');
        loadListings();
      } catch (err) {
        console.error('Delete flight error:', err);
        setError(err.response?.data?.message || 'Failed to delete flight');
      }
    }
  };

  const handleDeleteHotel = async (id) => {
    if (window.confirm('Delete this hotel? This will remove it from the traveler site.')) {
      try {
        await listingsAPI.deleteHotel(id);
        setSuccess('Hotel deleted successfully');
        loadListings();
      } catch (err) {
        console.error('Delete hotel error:', err);
        setError(err.response?.data?.message || 'Failed to delete hotel');
      }
    }
  };

  const handleDeleteCar = async (id) => {
    if (window.confirm('Delete this car? This will remove it from the traveler site.')) {
      try {
        await listingsAPI.deleteCar(id);
        setSuccess('Car deleted successfully');
        loadListings();
      } catch (err) {
        console.error('Delete car error:', err);
        setError(err.response?.data?.message || 'Failed to delete car');
      }
    }
  };

  const startEditCar = (car) => {
    setEditingCar(car);
    setCarData({
      car_id: car.car_id,
      car_type: car.car_type,
      company_name: car.company_name,
      model: car.model,
      year: car.year || '',
      transmission_type: car.transmission_type || 'Automatic',
      seats: car.seats || '',
      daily_rental_price: car.daily_rental_price,
      availability_status: car.availability_status || 'AVAILABLE',
      city: car.city || '',
      state: car.state || '',
    });
    // Load images for this car
    loadCarImages(car.car_id);
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditCar = () => {
    setEditingCar(null);
    setCarData({
      car_id: '',
      car_type: '',
      company_name: '',
      model: '',
      year: '',
      transmission_type: 'Automatic',
      seats: '',
      daily_rental_price: '',
      availability_status: 'AVAILABLE',
      city: '',
      state: '',
    });
    setCarImages([]);
  };

  const handleCarUpdate = async (e) => {
    e.preventDefault();
    try {
      await listingsAPI.updateCar(editingCar.car_id, {
        car_type: carData.car_type,
        company_name: carData.company_name,
        model: carData.model,
        year: carData.year,
        transmission_type: carData.transmission_type,
        seats: carData.seats,
        daily_rental_price: carData.daily_rental_price,
        availability_status: carData.availability_status,
        pickup_location: carData.pickup_location,
        city: carData.city,
        state: carData.state,
      });

      // Upload any newly selected images during edit
      if (carImageFiles && carImageFiles.length) {
        const toDataUrl = (file) => new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const dataUrls = await Promise.all(Array.from(carImageFiles).map(toDataUrl));
        await Promise.all(dataUrls.map(url => listingsAPI.addCarImage(editingCar.car_id, { url, type: 'exterior', caption: '' })));
      }

      setSuccess('Car updated successfully!');
      setError('');
      setCarImageFiles([]);
      setImagesRefreshKey((k) => k + 1);
      cancelEditCar();
      loadListings();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update car');
      setSuccess('');
    }
  };
  
  // ============================
  // Image management handlers
  // ============================
  const loadHotelImages = async (explicitId) => {
    const id = explicitId || hotelImageForm.hotel_id;
    if (!id) return;
    try {
      const res = await listingsAPI.getHotelImages(id);
      setHotelImages(res.data.data || []);
    } catch (e) {
      setError('Failed to load hotel images');
    }
  };

  const addHotelImage = async () => {
    try {
      await listingsAPI.addHotelImage(hotelImageForm.hotel_id, {
        url: hotelImageForm.url,
        type: hotelImageForm.type,
        caption: hotelImageForm.caption,
        is_primary: hotelImageForm.is_primary,
      });
      setSuccess('Hotel image added');
      setError('');
      setHotelImageForm({ ...hotelImageForm, url: '', caption: '' });
      await loadHotelImages();
    } catch (e) {
      setError('Failed to add hotel image');
    }
  };

  const deleteHotelImage = async (imageId) => {
    try {
      await listingsAPI.deleteHotelImage(hotelImageForm.hotel_id, imageId);
      setSuccess('Hotel image deleted');
      await loadHotelImages();
    } catch (e) {
      setError('Failed to delete hotel image');
    }
  };

  const startEditHotelImage = (img) => {
    setEditingHotelImage({ _id: img._id, url: img.url, type: img.type, caption: img.caption || '', is_primary: !!img.is_primary });
  };

  const cancelEditHotelImage = () => setEditingHotelImage(null);

  const saveHotelImageEdit = async () => {
    if (!editingHotelImage || !hotelImageForm.hotel_id) return;
    try {
      const { _id, url, type, caption, is_primary } = editingHotelImage;
      await listingsAPI.updateHotelImage(hotelImageForm.hotel_id, _id, { url, type, caption, is_primary });
      setSuccess('Hotel image updated');
      setEditingHotelImage(null);
      await loadHotelImages();
    } catch (e) {
      setError('Failed to update hotel image');
    }
  };

  const loadCarImages = async (explicitId) => {
    const id = explicitId || carImageForm.car_id;
    if (!id) return;
    try {
      const res = await listingsAPI.getCarImages(id);
      setCarImages(res.data.data || []);
    } catch (e) {
      setError('Failed to load car images');
    }
  };

  const addCarImage = async () => {
    try {
      await listingsAPI.addCarImage(carImageForm.car_id, {
        url: carImageForm.url,
        type: carImageForm.type,
        caption: carImageForm.caption,
      });
      setSuccess('Car image added');
      setError('');
      setCarImageForm({ ...carImageForm, url: '', caption: '' });
      await loadCarImages();
    } catch (e) {
      setError('Failed to add car image');
    }
  };

  const deleteCarImage = async (imageId) => {
    try {
      await listingsAPI.deleteCarImage(carImageForm.car_id, imageId);
      setSuccess('Car image deleted');
      await loadCarImages();
    } catch (e) {
      setError('Failed to delete car image');
    }
  };

  const startEditCarImage = (img) => {
    setEditingCarImage({ _id: img._id, url: img.url, type: img.type, caption: img.caption || '' });
  };

  const cancelEditCarImage = () => setEditingCarImage(null);

  const saveCarImageEdit = async () => {
    if (!editingCarImage || !carImageForm.car_id) return;
    try {
      const { _id, url, type, caption } = editingCarImage;
      await listingsAPI.updateCarImage(carImageForm.car_id, _id, { url, type, caption });
      setSuccess('Car image updated');
      setEditingCarImage(null);
      await loadCarImages();
    } catch (e) {
      setError('Failed to update car image');
    }
  };

  // Quick open handlers
  const openHotelImagesFor = async (hotelId) => {
    setHotelImageForm((prev) => ({ ...prev, hotel_id: hotelId }));
    await loadHotelImages(hotelId);
    setTimeout(() => hotelImagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const openCarImagesFor = async (carId) => {
    setCarImageForm((prev) => ({ ...prev, car_id: carId }));
    await loadCarImages(carId);
    setTimeout(() => carImagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };


  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
      <Typography variant="h4" gutterBottom>
        Manage Listings
      </Typography>
        <Button startIcon={<Refresh />} onClick={loadListings}>
          Refresh
        </Button>
      </Box>

      <Alert severity="info" sx={{ mb: 2 }}>
        Listings added here will automatically sync to the traveler booking site (port 3001)
      </Alert>

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper>
        <Tabs value={tab} onChange={(e, newValue) => setTab(newValue)}>
          <Tab icon={<Flight />} label={`Flights (${flights.length})`} />
          <Tab icon={<Hotel />} label={`Hotels (${hotels.length})`} />
          <Tab icon={<DirectionsCar />} label={`Cars (${cars.length})`} />
        </Tabs>

        {/* Flight Tab */}
        {tab === 0 && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>{editingFlight ? 'Edit Flight' : 'Add New Flight'}</Typography>
            <form onSubmit={editingFlight ? handleFlightUpdate : handleFlightSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Flight ID (e.g., AA123)" value={flightData.flight_id}
                    onChange={(e) => setFlightData({ ...flightData, flight_id: e.target.value })}
                    disabled={!!editingFlight}
                    helperText={editingFlight ? 'ID cannot be changed' : ''} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Airline Name" value={flightData.airline_name}
                    onChange={(e) => setFlightData({ ...flightData, airline_name: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Departure City" value={flightData.departure_airport}
                    onChange={(e) => setFlightData({ ...flightData, departure_airport: e.target.value })}
                    helperText="e.g., Chicago, Los Angeles, New York" />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Arrival City" value={flightData.arrival_airport}
                    onChange={(e) => setFlightData({ ...flightData, arrival_airport: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Departure Date & Time" type="datetime-local" InputLabelProps={{ shrink: true }}
                    value={flightData.departure_datetime} onChange={(e) => setFlightData({ ...flightData, departure_datetime: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Arrival Date & Time" type="datetime-local" InputLabelProps={{ shrink: true }}
                    value={flightData.arrival_datetime} onChange={(e) => setFlightData({ ...flightData, arrival_datetime: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="Duration (minutes)" type="number" value={flightData.duration}
                    onChange={(e) => setFlightData({ ...flightData, duration: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth select label="Flight Class" value={flightData.flight_class}
                    onChange={(e) => setFlightData({ ...flightData, flight_class: e.target.value })}>
                    <MenuItem value="Economy">Economy</MenuItem>
                    <MenuItem value="Business">Business</MenuItem>
                    <MenuItem value="First">First Class</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="Ticket Price ($)" type="number" value={flightData.ticket_price}
                    onChange={(e) => setFlightData({ ...flightData, ticket_price: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Total Seats" type="number" value={flightData.total_seats}
                    onChange={(e) => setFlightData({ ...flightData, total_seats: e.target.value, available_seats: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Available Seats" type="number" value={flightData.available_seats}
                    onChange={(e) => setFlightData({ ...flightData, available_seats: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button type="submit" variant="contained" size="large" fullWidth>
                      {editingFlight ? 'Update Flight' : 'Add Flight'}
                    </Button>
                    {editingFlight && (
                      <Button variant="outlined" size="large" fullWidth onClick={cancelEditFlight}>Cancel</Button>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </form>

            {/* Flight List */}
            <Divider sx={{ my: 4 }} />
            <Typography variant="h6" gutterBottom>Existing Flights</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Flight ID</TableCell>
                    <TableCell>Airline</TableCell>
                    <TableCell>Route</TableCell>
                    <TableCell>Price</TableCell>
                    <TableCell>Seats</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {flights.length === 0 ? (
                    <TableRow><TableCell colSpan={6} align="center">No flights added yet</TableCell></TableRow>
                  ) : (
                    flights.map((f) => (
                      <TableRow key={f.flight_id || f.id}>
                        <TableCell>{f.flight_id}</TableCell>
                        <TableCell>{f.airline_name}</TableCell>
                        <TableCell>{f.departure_airport} → {f.arrival_airport}</TableCell>
                        <TableCell>${f.ticket_price}</TableCell>
                        <TableCell>{f.available_seats}/{f.total_seats}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <IconButton size="small" color="primary" onClick={() => startEditFlight(f)}>
                              <Edit />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDeleteFlight(f.flight_id || f.id)}>
                              <Delete />
                            </IconButton>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {/* Hotel Tab */}
        {tab === 1 && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>{editingHotel ? 'Edit Hotel' : 'Add New Hotel'}</Typography>
            <form onSubmit={editingHotel ? handleHotelUpdate : handleHotelSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Hotel ID" value={hotelData.hotel_id}
                    onChange={(e) => setHotelData({ ...hotelData, hotel_id: e.target.value })}
                    disabled={!!editingHotel}
                    helperText={editingHotel ? 'ID cannot be changed' : ''} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Hotel Name" value={hotelData.hotel_name}
                    onChange={(e) => setHotelData({ ...hotelData, hotel_name: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <TextField required fullWidth label="Address" value={hotelData.address}
                    onChange={(e) => setHotelData({ ...hotelData, address: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="City" value={hotelData.city}
                    onChange={(e) => setHotelData({ ...hotelData, city: e.target.value })}
                    helperText="e.g., New York, Los Angeles" />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="State (2-letter)" value={hotelData.state}
                    onChange={(e) => setHotelData({ ...hotelData, state: e.target.value.toUpperCase() })}
                    inputProps={{ maxLength: 2 }} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="ZIP Code" value={hotelData.zip_code}
                    onChange={(e) => setHotelData({ ...hotelData, zip_code: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="Star Rating (1-5)" type="number" inputProps={{ min: 1, max: 5 }}
                    value={hotelData.star_rating} onChange={(e) => setHotelData({ ...hotelData, star_rating: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="Total Rooms" type="number" value={hotelData.total_rooms}
                    onChange={(e) => setHotelData({ ...hotelData, total_rooms: e.target.value, available_rooms: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField required fullWidth label="Available Rooms" type="number" value={hotelData.available_rooms}
                    onChange={(e) => setHotelData({ ...hotelData, available_rooms: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Room Type" value={hotelData.room_type}
                    onChange={(e) => setHotelData({ ...hotelData, room_type: e.target.value })}
                    helperText="e.g., Standard, Deluxe, Suite" />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Price per Night ($)" type="number" value={hotelData.price_per_night}
                    onChange={(e) => setHotelData({ ...hotelData, price_per_night: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth label="Amenities (comma-separated)" placeholder="WiFi, Breakfast, Parking, Pool"
                    value={hotelData.amenities} onChange={(e) => setHotelData({ ...hotelData, amenities: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <Button variant="outlined" component="label" fullWidth>
                    Upload Images (Optional)
                    <input type="file" hidden multiple accept="image/*" onChange={(e) => setHotelImageFiles(e.target.files)} />
                  </Button>
                  {hotelImageFiles.length > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      {hotelImageFiles.length} file(s) selected
                    </Typography>
                  )}
                </Grid>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button type="submit" variant="contained" size="large" fullWidth>
                      {editingHotel ? 'Update Hotel' : 'Add Hotel'}
                    </Button>
                    {editingHotel && (
                      <Button variant="outlined" size="large" fullWidth onClick={cancelEditHotel}>Cancel</Button>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </form>

            <Divider sx={{ my: 4 }} />
            <Typography variant="h6" gutterBottom>Existing Hotels</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Hotel ID</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>City</TableCell>
                    <TableCell>Stars</TableCell>
                    <TableCell>Price/Night</TableCell>
                    <TableCell>Rooms</TableCell>
                    <TableCell>Images</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {hotels.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center">No hotels added yet</TableCell></TableRow>
                  ) : (
                    hotels.map((h) => (
                      <TableRow key={h.hotel_id || h.id}>
                        <TableCell>{h.hotel_id}</TableCell>
                        <TableCell>{h.hotel_name}</TableCell>
                        <TableCell>{h.city}, {h.state}</TableCell>
                        <TableCell>{'⭐'.repeat(h.star_rating || 3)}</TableCell>
                        <TableCell>${h.price_per_night}</TableCell>
                        <TableCell>{h.available_rooms}/{h.total_rooms}</TableCell>
                        <TableCell>
                          <HotelImageThumbnails hotelId={h.hotel_id || h.id} refreshKey={imagesRefreshKey} />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <IconButton size="small" color="primary" onClick={() => startEditHotel(h)}>
                              <Edit />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDeleteHotel(h.hotel_id || h.id)}>
                              <Delete />
                            </IconButton>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Hotel Images Management */}
            <Box sx={{ mt: 4 }} ref={hotelImagesRef}>
              <Typography variant="h6" gutterBottom>Hotel Images</Typography>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} md={3}>
                  <TextField label="Hotel ID" fullWidth value={hotelImageForm.hotel_id} onChange={(e)=>setHotelImageForm({ ...hotelImageForm, hotel_id: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={5}>
                  <TextField label="Image URL" fullWidth value={hotelImageForm.url} onChange={(e)=>setHotelImageForm({ ...hotelImageForm, url: e.target.value })} />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField select label="Type" fullWidth value={hotelImageForm.type} onChange={(e)=>setHotelImageForm({ ...hotelImageForm, type: e.target.value })}>
                    <MenuItem value="exterior">Exterior</MenuItem>
                    <MenuItem value="room">Room</MenuItem>
                    <MenuItem value="bathroom">Bathroom</MenuItem>
                    <MenuItem value="lobby">Lobby</MenuItem>
                    <MenuItem value="pool">Pool</MenuItem>
                    <MenuItem value="restaurant">Restaurant</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField label="Caption" fullWidth value={hotelImageForm.caption} onChange={(e)=>setHotelImageForm({ ...hotelImageForm, caption: e.target.value })} />
                </Grid>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button variant="outlined" onClick={loadHotelImages} disabled={!hotelImageForm.hotel_id}>Load Images</Button>
                    <Button variant="contained" onClick={addHotelImage} disabled={!hotelImageForm.hotel_id || !hotelImageForm.url}>Add Image</Button>
                  </Box>
                </Grid>
              </Grid>
              <Grid container spacing={2}>
                {hotelImages.map((img) => (
                  <Grid item xs={12} md={4} key={img._id}>
                    <Paper sx={{ p: 2 }}>
                      {editingHotelImage && editingHotelImage._id === img._id ? (
                        <Box>
                          <TextField label="Image URL" fullWidth sx={{ mb: 1 }} value={editingHotelImage.url} onChange={(e)=>setEditingHotelImage({ ...editingHotelImage, url: e.target.value })} />
                          <TextField select label="Type" fullWidth sx={{ mb: 1 }} value={editingHotelImage.type} onChange={(e)=>setEditingHotelImage({ ...editingHotelImage, type: e.target.value })}>
                            <MenuItem value="exterior">Exterior</MenuItem>
                            <MenuItem value="room">Room</MenuItem>
                            <MenuItem value="bathroom">Bathroom</MenuItem>
                            <MenuItem value="lobby">Lobby</MenuItem>
                            <MenuItem value="pool">Pool</MenuItem>
                            <MenuItem value="restaurant">Restaurant</MenuItem>
                            <MenuItem value="other">Other</MenuItem>
                          </TextField>
                          <TextField label="Caption" fullWidth sx={{ mb: 1 }} value={editingHotelImage.caption} onChange={(e)=>setEditingHotelImage({ ...editingHotelImage, caption: e.target.value })} />
                          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                            <Button size="small" variant="contained" onClick={saveHotelImageEdit}>Save</Button>
                            <Button size="small" onClick={cancelEditHotelImage}>Cancel</Button>
                          </Box>
                        </Box>
                      ) : (
                        <Box>
                          <Typography variant="body2" gutterBottom>{img.type} {img.is_primary ? '(Primary)' : ''}</Typography>
                          <img src={img.url} alt={img.caption || img.type} style={{ width: '100%', borderRadius: 8 }} />
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>{img.caption}</Typography>
                          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                            <Button size="small" onClick={()=>startEditHotelImage(img)}>Edit</Button>
                            <Button size="small" color="error" onClick={() => deleteHotelImage(img._id)}>Delete</Button>
                          </Box>
                        </Box>
                      )}
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Box>

          </Box>
        )}
        {/* Car Tab */}
        {tab === 2 && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>{editingCar ? 'Edit Car' : 'Add New Car'}</Typography>
            <form onSubmit={editingCar ? handleCarUpdate : handleCarSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Car ID" value={carData.car_id}
                    onChange={(e) => setCarData({ ...carData, car_id: e.target.value })}
                    disabled={!!editingCar}
                    helperText={editingCar ? 'ID cannot be changed' : ''} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth select label="Car Type" value={carData.car_type}
                    onChange={(e) => setCarData({ ...carData, car_type: e.target.value })}>
                    <MenuItem value="Economy">Economy</MenuItem>
                    <MenuItem value="Compact">Compact</MenuItem>
                    <MenuItem value="Midsize">Midsize</MenuItem>
                    <MenuItem value="Full-size">Full-size</MenuItem>
                    <MenuItem value="SUV">SUV</MenuItem>
                    <MenuItem value="Luxury">Luxury</MenuItem>
                    <MenuItem value="Minivan">Minivan</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Company Name" value={carData.company_name}
                    onChange={(e) => setCarData({ ...carData, company_name: e.target.value })}
                    helperText="e.g., Hertz, Enterprise, Avis" />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Model" value={carData.model}
                    onChange={(e) => setCarData({ ...carData, model: e.target.value })}
                    helperText="e.g., Toyota Camry, Ford Explorer" />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Year" type="number" value={carData.year}
                    onChange={(e) => setCarData({ ...carData, year: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth select label="Transmission" value={carData.transmission_type}
                    onChange={(e) => setCarData({ ...carData, transmission_type: e.target.value })}>
                    <MenuItem value="Automatic">Automatic</MenuItem>
                    <MenuItem value="Manual">Manual</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Seats" type="number" value={carData.seats}
                    onChange={(e) => setCarData({ ...carData, seats: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField required fullWidth label="Daily Rental Price ($)" type="number" value={carData.daily_rental_price}
                    onChange={(e) => setCarData({ ...carData, daily_rental_price: e.target.value })} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth label="City" value={carData.city}
                    onChange={(e) => setCarData({ ...carData, city: e.target.value })}
                    helperText="e.g., San Francisco, New York" />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth label="State" value={carData.state}
                    onChange={(e) => setCarData({ ...carData, state: e.target.value })}
                    helperText="2-letter code: CA, NY, TX" inputProps={{ maxLength: 2 }} />
                </Grid>
                <Grid item xs={12}>
                  <Button variant="outlined" component="label" fullWidth>
                    Upload Images (Optional)
                    <input type="file" hidden multiple accept="image/*" onChange={(e) => setCarImageFiles(e.target.files)} />
                  </Button>
                  {carImageFiles.length > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      {carImageFiles.length} file(s) selected
                    </Typography>
                  )}
                </Grid>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button type="submit" variant="contained" size="large" fullWidth>
                      {editingCar ? 'Update Car' : 'Add Car'}
                    </Button>
                    {editingCar && (
                      <Button variant="outlined" size="large" fullWidth onClick={cancelEditCar}>
                        Cancel
                      </Button>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </form>

            <Divider sx={{ my: 4 }} />
            <Typography variant="h6" gutterBottom>Existing Cars</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Car ID</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Model</TableCell>
                    <TableCell>Company</TableCell>
                    <TableCell>Price/Day</TableCell>
                    <TableCell>Images</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cars.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center">No cars added yet</TableCell></TableRow>
                  ) : (
                    cars.map((c) => (
                      <TableRow key={c.car_id || c.id}>
                        <TableCell>{c.car_id}</TableCell>
                        <TableCell><Chip size="small" label={c.car_type} /></TableCell>
                        <TableCell>{c.model} ({c.year})</TableCell>
                        <TableCell>{c.company_name}</TableCell>
                        <TableCell>${c.daily_rental_price}</TableCell>
                        <TableCell>
                          <CarImageThumbnails carId={c.car_id || c.id} refreshKey={imagesRefreshKey} />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <IconButton size="small" color="primary" onClick={() => startEditCar(c)}>
                              <Edit />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDeleteCar(c.car_id || c.id)}>
                              <Delete />
                            </IconButton>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            

          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default Listings;
