import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Star, Utensils, Navigation } from 'lucide-react';
import api from '../services/api';

const Restaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [userCoords, setUserCoords] = useState(null);
  const [sortByDistance, setSortByDistance] = useState(false);

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return null;
    const R = 6371; // Radius of Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c;
    return d.toFixed(1); // 1 decimal place
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (err) => {
          console.log("Geolocation permission or retrieval error:", err);
        }
      );
    }
  }, []);

  const fetchRestaurants = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (location) params.location = location;
      if (cuisine) params.cuisine = cuisine;

      const res = await api.get('/restaurants', { params });
      if (res.data.success) {
        setRestaurants(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [search, location, cuisine]);

  const processedRestaurants = restaurants.map(r => {
    const dist = userCoords && r.coordinates && r.coordinates.latitude && r.coordinates.longitude
      ? calculateDistance(userCoords.latitude, userCoords.longitude, r.coordinates.latitude, r.coordinates.longitude)
      : null;
    return { ...r, distance: dist ? parseFloat(dist) : null };
  });

  const finalRestaurants = sortByDistance
    ? [...processedRestaurants].sort((a, b) => {
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      })
    : processedRestaurants;

  const cuisines = ['Italian', 'Continental', 'Chinese', 'Thai', 'Asian Fusion', 'Desserts'];

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Explore Restaurants</h1>
        <p className="text-xs text-slate-400 mt-1">Browse, search, check hourly occupancy levels, and lock your dining table reservations.</p>
      </div>

      {/* Filter bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search size={16} />
            </span>
            <input
              type="text"
              placeholder="Search by restaurant name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <MapPin size={16} />
            </span>
            <input
              type="text"
              placeholder="Search by city/location..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Cuisine Filter & Distance Sort */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {userCoords && (
            <button
              onClick={() => setSortByDistance(!sortByDistance)}
              className={`text-xs px-3.5 py-2 rounded-xl border transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                sortByDistance
                  ? 'border-amber-500 bg-amber-500 text-white font-medium shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500'
              }`}
            >
              <Navigation size={12} className={sortByDistance ? 'animate-pulse' : ''} />
              Nearby Proximity
            </button>
          )}

          <button
            onClick={() => setCuisine('')}
            className={`text-xs px-3.5 py-2 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
              cuisine === ''
                ? 'border-amber-500 bg-amber-500 text-white font-medium shadow-sm'
                : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500'
            }`}
          >
            All
          </button>
          {cuisines.map((c) => (
            <button
              key={c}
              onClick={() => setCuisine(c)}
              className={`text-xs px-3.5 py-2 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                cuisine === c
                  ? 'border-amber-500 bg-amber-500 text-white font-medium shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : restaurants.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
          <Utensils size={44} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm font-semibold">No results match your search filters</p>
          <p className="text-xs text-slate-400 mt-1">Try resetting the fields or changing the location keywords.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {finalRestaurants.map((restaurant) => (
            <div
              key={restaurant._id}
              className="group rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-0.5 transition-all"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={restaurant.image}
                  alt={restaurant.name}
                  className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent"></div>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-[10px] text-white flex items-center gap-1 font-semibold">
                  <MapPin size={10} /> {restaurant.location} {restaurant.distance !== undefined && restaurant.distance !== null && ` • ${restaurant.distance} km`}
                </span>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 group-hover:text-amber-500 transition-colors">
                      {restaurant.name}
                    </h3>
                    <div className="flex items-center gap-0.5 text-xs font-bold text-amber-500 shrink-0">
                      <Star size={14} fill="currentColor" />
                      <span>{restaurant.averageRating || 'New'}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{restaurant.description}</p>
                </div>

                <div className="flex flex-wrap gap-1">
                  {restaurant.cuisine.map((c) => (
                    <span
                      key={c}
                      className="text-[9px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300"
                    >
                      {c}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-50 dark:border-slate-700 flex justify-between items-center">
                  <span className="text-[10px] text-slate-400">Hours: {restaurant.businessHours.open} - {restaurant.businessHours.close}</span>
                  <Link
                    to={`/restaurants/${restaurant._id}`}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-md transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Restaurants;
