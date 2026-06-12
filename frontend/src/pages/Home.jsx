import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Sparkles, Star, Utensils, ChevronRight } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState([]);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [loading, setLoading] = useState(true);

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
      console.error('Error fetching restaurants:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAiSuggestions = async () => {
    if (!user || user.role !== 'customer') return;
    try {
      const res = await api.get('/ai/recommendations/restaurants');
      if (res.data.success) {
        setAiSuggestions(res.data.data);
      }
    } catch (err) {
      console.error('AI suggestions error:', err);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [search, location, cuisine]);

  useEffect(() => {
    fetchAiSuggestions();
  }, [user]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRestaurants();
  };

  const filterCuisines = ['Italian', 'Continental', 'Chinese', 'Thai', 'Asian Fusion', 'Desserts'];

  return (
    <div className="space-y-12 pb-16">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 text-white py-20 px-6 sm:px-12 lg:px-20 shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(245,158,11,0.1),transparent_50%)]"></div>
        <div className="relative z-10 max-w-4xl space-y-6">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <Sparkles size={12} className="animate-pulse" /> Reserve & Pre-Order Instantly
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Discover the Art of <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-500">
              Smart Fine Dining
            </span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base lg:text-lg max-w-2xl leading-relaxed">
            Reserve prime tables in real-time, pre-order culinary masterpieces, and skip waiting lines. Empowered by personalized taste predictions.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-2 p-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 max-w-3xl">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search size={16} />
              </span>
              <input
                type="text"
                placeholder="Restaurant name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-3 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl focus:outline-none"
              />
            </div>

            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <MapPin size={16} />
              </span>
              <input
                type="text"
                placeholder="City/location..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full pl-9 pr-3 py-3 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl focus:outline-none"
              />
            </div>

            <div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Find Restaurants</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 2. AI Personalized Recommendations */}
      {user && user.role === 'customer' && aiSuggestions.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Sparkles size={20} />
            </span>
            <div>
              <h2 className="text-xl font-bold">AI Recommendations For You</h2>
              <p className="text-xs text-slate-400">Tailored suggestions matching your favorite cuisines & preferences</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {aiSuggestions.map((restaurant) => (
              <div
                key={restaurant._id}
                className="group relative rounded-2xl bg-white dark:bg-slate-800 border border-amber-500/30 dark:border-amber-500/20 shadow-xl overflow-hidden hover:-translate-y-1 transition-all"
              >
                <div className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-amber-500 text-[10px] font-bold text-white flex items-center gap-1">
                  <Sparkles size={10} /> Smart Match
                </div>
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={restaurant.image}
                    alt={restaurant.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent"></div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h3 className="font-bold text-base truncate">{restaurant.name}</h3>
                    <p className="text-[10px] text-slate-200 truncate">{restaurant.location}</p>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium italic">
                    "{restaurant.aiRecommendationReason}"
                  </p>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 truncate max-w-[150px]">{restaurant.cuisine.join(', ')}</span>
                    <span className="font-semibold text-amber-500 flex items-center gap-0.5">
                      <Star size={14} fill="currentColor" /> {restaurant.averageRating || 'New'}
                    </span>
                  </div>
                  <Link
                    to={`/restaurants/${restaurant._id}`}
                    className="block text-center py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold transition-colors"
                  >
                    Reserve Table
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Browse Restaurants & Quick Filters */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Popular Culinary Venues</h2>
            <p className="text-xs text-slate-400">Discover and book tables at top-rated local dining partners</p>
          </div>

          {/* Quick Cuisine Chips */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setCuisine('')}
              className={`text-xs px-3.5 py-1.5 rounded-full border transition-all cursor-pointer whitespace-nowrap ${
                cuisine === ''
                  ? 'border-amber-500 bg-amber-500 text-white font-medium shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500'
              }`}
            >
              All Cuisines
            </button>
            {filterCuisines.map((c) => (
              <button
                key={c}
                onClick={() => setCuisine(c)}
                className={`text-xs px-3.5 py-1.5 rounded-full border transition-all cursor-pointer whitespace-nowrap ${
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

        {/* Loading Spinner */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : restaurants.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
            <Utensils size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-sm font-semibold">No restaurants found</p>
            <p className="text-xs text-slate-400 mt-1">Try tweaking your search parameters or cuisine filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {restaurants.map((restaurant) => (
              <div
                key={restaurant._id}
                className="group rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-md overflow-hidden hover:shadow-xl transition-shadow"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={restaurant.image}
                    alt={restaurant.name}
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent"></div>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-[10px] text-white flex items-center gap-1 font-semibold">
                    <MapPin size={10} /> {restaurant.location}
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
                      Book Table
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
