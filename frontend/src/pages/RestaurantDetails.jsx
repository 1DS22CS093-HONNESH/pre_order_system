import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Star, MapPin, Clock, Sparkles, AlertTriangle, MessageSquare, Plus, ShoppingBag, QrCode, Utensils, Navigation, Globe } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const RestaurantDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { cartItems, addToCart } = useCart();
  const navigate = useNavigate();

  // Primary state
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // AI & Booking states
  const [aiMenuRecs, setAiMenuRecs] = useState([]);
  const [crowdData, setCrowdData] = useState(null);
  const [bookingDate, setBookingDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 1); // default to tomorrow
    return today.toISOString().split('T')[0];
  });
  const [bookingSlot, setBookingSlot] = useState('19:00');
  const [guestCount, setGuestCount] = useState(2);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  // Active Category filter for menu
  const [activeCategory, setActiveCategory] = useState('All');
  
  // Review submission state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  
  // QR Code state
  const [showQR, setShowQR] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch details, menu, and reviews in parallel
      const [restRes, menuRes, reviewsRes] = await Promise.all([
        api.get(`/restaurants/${id}`),
        api.get(`/menus/restaurant/${id}`),
        api.get(`/reviews/restaurant/${id}`),
      ]);

      if (restRes.data.success) setRestaurant(restRes.data.data);
      if (menuRes.data.success) setMenuItems(menuRes.data.data);
      if (reviewsRes.data.success) setReviews(reviewsRes.data.data);

    } catch (err) {
      console.error('Error fetching restaurant details:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCrowdPredictions = async () => {
    try {
      const res = await api.get(`/ai/crowd/${id}`, { params: { date: bookingDate } });
      if (res.data.success) {
        setCrowdData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load crowd stats:', err);
    }
  };

  const fetchAiMenuRecommendations = async () => {
    if (!user || user.role !== 'customer') return;
    try {
      const res = await api.post('/ai/recommendations/dishes', { restaurantId: id });
      if (res.data.success) {
        setAiMenuRecs(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load AI dish recommendations:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    if (restaurant) {
      fetchCrowdPredictions();
    }
  }, [id, bookingDate, restaurant]);

  useEffect(() => {
    if (restaurant && user) {
      fetchAiMenuRecommendations();
    }
  }, [id, restaurant, user]);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');

    if (!user) {
      navigate('/login');
      return;
    }

    setBookingLoading(true);
    try {
      const res = await api.post('/bookings', {
        restaurantId: id,
        bookingDate,
        timeSlot: bookingSlot,
        guestCount,
        preOrderItems: cartItems.map(item => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          price: item.price
        })),
        specialInstructions,
      });

      if (res.data.success) {
        setBookingSuccess('Booking successfully requested! Head to your Cart to pay and confirm reservation.');
        // Set restaurant ID on cart
        // Navigate to Cart
        setTimeout(() => {
          navigate('/cart');
        }, 1500);
      }
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Failed to place booking. Please try another slot.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    if (!user) {
      navigate('/login');
      return;
    }

    try {
      const res = await api.post('/reviews', {
        restaurantId: id,
        rating,
        comment,
      });

      if (res.data.success) {
        setReviewSuccess('Thank you for your feedback!');
        setComment('');
        // Refresh reviews list
        const reviewsRes = await api.get(`/reviews/restaurant/${id}`);
        if (reviewsRes.data.success) setReviews(reviewsRes.data.data);
      }
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Failed to post review. You might have already reviewed.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-10 h-10 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="text-center py-24">
        <p className="text-sm font-semibold">Restaurant not found.</p>
        <Link to="/" className="text-xs text-amber-500 hover:text-amber-600 mt-2 inline-block">Back Home</Link>
      </div>
    );
  }

  // Get categories from menu items
  const categories = ['All', ...new Set(menuItems.map(item => item.category))];
  const filteredMenuItems = activeCategory === 'All'
    ? menuItems
    : menuItems.filter(item => item.category === activeCategory);

  const qrUrl = `${window.location.origin}/restaurants/${id}`;

  const directionsUrl = restaurant.coordinates && restaurant.coordinates.latitude && restaurant.coordinates.longitude
    ? `https://www.google.com/maps/dir/?api=1&destination=${restaurant.coordinates.latitude},${restaurant.coordinates.longitude}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(restaurant.address)}`;

  return (
    <div className="space-y-8 pb-20">
      {/* 1. Header Banner */}
      <section className="relative rounded-3xl overflow-hidden h-72 sm:h-96 shadow-xl">
        <img
          src={restaurant.image}
          alt={restaurant.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>
        <div className="absolute bottom-6 left-6 right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold">{restaurant.name}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-200">
              <span className="font-semibold text-amber-400 flex items-center gap-0.5">
                <Star size={16} fill="currentColor" /> {restaurant.averageRating || 'New'} ({restaurant.totalReviews} reviews)
              </span>
              <span>•</span>
              <span className="flex items-center gap-1"><MapPin size={14} /> {restaurant.address}</span>
              <span>•</span>
              <span className="flex items-center gap-1"><Clock size={14} /> {restaurant.businessHours.open} - {restaurant.businessHours.close}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            {restaurant.website && (
              <a
                href={restaurant.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/25 text-white text-xs font-semibold shadow-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Globe size={16} /> Website
              </a>
            )}
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Navigation size={16} /> Get Directions
            </a>
            <button
              onClick={() => setShowQR(!showQR)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/25 text-white text-xs font-semibold shadow-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <QrCode size={16} /> QR Code Menu
            </button>
          </div>
        </div>
      </section>

      {/* QR Code Drawer */}
      {showQR && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-lg max-w-sm mx-auto text-center space-y-4">
          <h4 className="font-bold text-sm">Scan Menu on Mobile</h4>
          <p className="text-xs text-slate-400">Scan this QR Code to access this menu directly from your phone.</p>
          <div className="flex justify-center p-4 bg-white rounded-xl inline-block">
            <QRCodeSVG value={qrUrl} size={150} />
          </div>
          <button
            onClick={() => setShowQR(false)}
            className="w-full py-2 text-xs rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Grid split: Reservation Form & AI predictions on Left, Menu/Reviews on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Booking & Crowd Forecast */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Reservation Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-lg space-y-4">
            <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Clock size={18} className="text-amber-500" /> Book Table
            </h3>

            {bookingSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-xs border border-emerald-100 dark:border-emerald-900/30">
                {bookingSuccess}
              </div>
            )}

            {bookingError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs border border-red-100 dark:border-red-900/30">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-500 mb-1">RESERVATION DATE</label>
                <input
                  type="date"
                  required
                  value={bookingDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">TIMESLOT</label>
                <select
                  value={bookingSlot}
                  onChange={(e) => setBookingSlot(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  <option value="12:00">12:00 PM (Lunch)</option>
                  <option value="13:00">01:00 PM (Lunch)</option>
                  <option value="14:00">02:00 PM (Lunch)</option>
                  <option value="18:00">06:00 PM (Dinner)</option>
                  <option value="19:00">07:00 PM (Dinner)</option>
                  <option value="20:00">08:00 PM (Dinner)</option>
                  <option value="21:00">09:00 PM (Dinner)</option>
                  <option value="22:00">10:00 PM (Dinner)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">GUESTS COUNT</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  required
                  value={guestCount}
                  onChange={(e) => setGuestCount(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">SPECIAL INSTRUCTIONS</label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="E.g., Window seat, allergen alerts..."
                  rows="2"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={bookingLoading}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs shadow-md disabled:opacity-50 transition-colors cursor-pointer"
              >
                {bookingLoading ? 'Requesting...' : 'Confirm Table & Pre-Order'}
              </button>
            </form>
          </div>

          {/* AI Crowd Predictions */}
          {crowdData && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-lg space-y-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Sparkles size={16} className="text-amber-500 animate-pulse" /> AI Crowd Forecaster
              </h3>
              <p className="text-[11px] text-slate-400">
                Peak crowd hours on {new Date(bookingDate).toLocaleDateString()}: <span className="font-semibold text-red-500">{crowdData.peakHours.join(', ')}</span>
              </p>

              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Recommended Slots (Lowest Occupancy):</p>
                {crowdData.bestReservationTimes.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 flex justify-between items-center text-xs"
                  >
                    <div>
                      <span className="font-bold text-amber-500">{item.time}</span>
                      <span className="text-[10px] text-slate-400 ml-2">({item.occupancyRate}% full)</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-semibold ${
                      item.status === 'Low Crowd' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' : 'bg-amber-100 text-amber-600'
                    }`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Location & Website Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-lg space-y-4">
            <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <MapPin size={18} className="text-amber-500" /> Location & Website
            </h3>
            
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2 text-slate-600 dark:text-slate-350">
                <MapPin size={16} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-700 dark:text-slate-200">Address</p>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400 leading-relaxed">{restaurant.address}</p>
                </div>
              </div>

              {restaurant.website && (
                <div className="flex items-start gap-2 text-slate-600 dark:text-slate-350">
                  <Globe size={16} className="text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">Website</p>
                    <a 
                      href={restaurant.website} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="mt-0.5 text-amber-500 hover:text-amber-600 hover:underline break-all inline-block"
                    >
                      {restaurant.website}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold shadow-md transition-colors cursor-pointer text-center"
              >
                <Navigation size={14} /> Get Directions
              </a>
              {restaurant.website ? (
                <a
                  href={restaurant.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-semibold transition-colors cursor-pointer text-center"
                >
                  <Globe size={14} /> Visit Website
                </a>
              ) : (
                <div className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-400 font-semibold border border-slate-100 dark:border-slate-800 select-none text-center">
                  No Website
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Menu Recommendations, Pre-order selector, Reviews */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* AI Personal recommendations */}
          {user && aiMenuRecs.length > 0 && (
            <div className="p-6 rounded-2xl bg-amber-500/5 border border-amber-500/20 shadow-md space-y-4">
              <h3 className="font-bold text-sm flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Sparkles size={16} className="animate-spin" style={{ animationDuration: '4s' }} /> Personalized Recommendations For You
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {aiMenuRecs.map((dish) => (
                  <div
                    key={dish._id}
                    className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex justify-between items-start gap-1">
                        <span className="font-bold text-xs line-clamp-1">{dish.name}</span>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dish.isVeg ? 'bg-emerald-500' : 'bg-red-500'}`} title={dish.isVeg ? 'Veg' : 'Non-Veg'}></span>
                      </div>
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 italic line-clamp-2">
                        {dish.reason}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-semibold text-xs">INR {dish.price}</span>
                      <button
                        onClick={() => addToCart({ menuItemId: dish._id, name: dish.name, price: dish.price, image: dish.image }, id)}
                        className="p-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition-colors cursor-pointer"
                        title="Add to pre-order"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Menu Selector */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-lg space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Utensils size={18} className="text-amber-500" /> Food Menu (Pre-Order Available)
              </h3>

              {/* Categories */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-1">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveCategory(c)}
                    className={`text-[10px] font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                      activeCategory === c
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Items Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredMenuItems.map((item) => (
                <div
                  key={item._id}
                  className="flex gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-amber-500/30 transition-colors"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.isVeg ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                        <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate">{item.name}</h4>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{item.description}</p>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="font-bold text-xs">INR {item.price}</span>
                      <button
                        onClick={() => addToCart({ menuItemId: item._id, name: item.name, price: item.price, image: item.image }, id)}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] shadow-sm transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Plus size={10} /> Add Pre-order
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Feedback & Review Feed */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-lg space-y-6">
            <h3 className="font-bold text-base flex items-center gap-2">
              <MessageSquare size={18} className="text-amber-500" /> Customer Reviews
            </h3>

            {/* Review form */}
            {user && user.role === 'customer' && (
              <form onSubmit={handleReviewSubmit} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100">Write a Review</h4>
                
                {reviewSuccess && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{reviewSuccess}</p>
                )}
                {reviewError && (
                  <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">{reviewError}</p>
                )}

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-500">RATING:</span>
                  <div className="flex gap-1 text-amber-500 cursor-pointer">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={16}
                        fill={star <= rating ? 'currentColor' : 'none'}
                        onClick={() => setRating(star)}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your dining experience..."
                    className="flex-1 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Submit
                  </button>
                </div>
              </form>
            )}

            {/* Reviews list */}
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No reviews posted yet. Be the first to review!</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev._id} className="p-3 border-b border-slate-50 dark:border-slate-750/30 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-800 dark:text-slate-100">{rev.userId?.name}</span>
                        <div className="flex text-amber-500 text-[10px]">
                          {[...Array(rev.rating)].map((_, i) => (
                            <Star key={i} size={10} fill="currentColor" />
                          ))}
                        </div>
                      </div>
                      <span className="text-[9px] text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rev.comment}</p>
                    
                    {/* Owner reply */}
                    {rev.reply && (
                      <div className="p-3 rounded-lg bg-amber-50/20 dark:bg-slate-900 border-l-2 border-amber-500 mt-2">
                        <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400">Management Response:</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 italic">"{rev.reply}"</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default RestaurantDetails;
