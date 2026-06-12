import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user, updatePreferences } = useAuth();
  const [dietary, setDietary] = useState('None');
  const [favCuisines, setFavCuisines] = useState([]);
  const [newCuisine, setNewCuisine] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user && user.preferences) {
      setDietary(user.preferences.dietary || 'None');
      setFavCuisines(user.preferences.favoriteCuisines || []);
    }
  }, [user]);

  const handlePreferencesSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      const res = await updatePreferences(dietary, favCuisines);
      if (res.success) {
        setSuccess('Culinary preferences updated successfully!');
      } else {
        setError(res.message);
      }
    } catch (err) {
      setError('An error occurred while updating profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCuisine = () => {
    if (!newCuisine.trim()) return;
    if (favCuisines.includes(newCuisine.trim())) {
      setNewCuisine('');
      return;
    }
    setFavCuisines(prev => [...prev, newCuisine.trim()]);
    setNewCuisine('');
  };

  const handleRemoveCuisine = (c) => {
    setFavCuisines(prev => prev.filter(item => item !== c));
  };

  if (!user) {
    return (
      <div className="text-center py-20 text-xs text-slate-400">
        Please sign in to view your profile page.
      </div>
    );
  }

  const dietaryOptions = ['None', 'Veg', 'Non-Veg', 'Vegan', 'Gluten-Free'];

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Account Profile</h1>
        <p className="text-xs text-slate-400 mt-1">Manage user contact details, dietary parameters, and customized flavor selections.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Contact Info Card */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-md space-y-6 md:col-span-1">
          <div className="text-center space-y-2">
            <div className="h-16 w-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{user.name}</h3>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-[10px] font-bold text-slate-500 capitalize">{user.role}</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <Mail size={14} className="shrink-0" />
              <span className="truncate">{user.email}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <Phone size={14} className="shrink-0" />
              <span>{user.phone || 'No phone set'}</span>
            </div>
          </div>
        </div>

        {/* Preferences Form Card */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-md space-y-6 md:col-span-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
              <Sparkles size={16} />
            </span>
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">AI Taste Preferences</h3>
          </div>

          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 flex items-center gap-2 border border-emerald-100 dark:border-emerald-900/30">
              <CheckCircle2 size={16} />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2 border border-red-100 dark:border-red-900/30">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handlePreferencesSubmit} className="space-y-6">
            
            {/* Dietary */}
            <div>
              <label className="block font-semibold text-slate-500 mb-2">DIETARY REGIMEN</label>
              <div className="flex flex-wrap gap-2">
                {dietaryOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDietary(opt)}
                    className={`px-3 py-1.5 rounded-xl border font-semibold transition-all cursor-pointer ${
                      dietary === opt
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Favorite cuisines list */}
            <div>
              <label className="block font-semibold text-slate-500 mb-2">FAVORITE CUISINES</label>
              
              <div className="flex flex-wrap gap-1.5 mb-3">
                {favCuisines.length === 0 ? (
                  <p className="text-[10px] text-slate-400">No cuisines saved yet. Type below to append.</p>
                ) : (
                  favCuisines.map((c) => (
                    <span
                      key={c}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCuisine(c)}
                        className="hover:text-red-500 text-slate-400 font-semibold"
                      >
                        ×
                      </button>
                    </span>
                  ))
                )}
              </div>

              <div className="flex gap-2 max-w-sm">
                <input
                  type="text"
                  value={newCuisine}
                  onChange={(e) => setNewCuisine(e.target.value)}
                  placeholder="E.g., Italian, Continental, Chinese"
                  className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCuisine}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl font-bold cursor-pointer transition-colors"
                >
                  Add
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-md disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Saving preferences...' : 'Save Preferences'}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
