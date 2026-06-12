import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import {
  Users,
  Building,
  Calendar,
  DollarSign,
  Ban,
  Trash2,
  Shield,
  TrendingUp,
  MapPin,
  Star,
  Activity
} from 'lucide-react';
import api from '../../services/api';

// Register ChartJS
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, restaurants
  const [analytics, setAnalytics] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [restaurantsList, setRestaurantsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, usersRes, restRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users'),
        api.get('/admin/restaurants')
      ]);

      if (analyticsRes.data.success) setAnalytics(analyticsRes.data.data);
      if (usersRes.data.success) setUsersList(usersRes.data.data);
      if (restRes.data.success) setRestaurantsList(restRes.data.data);

    } catch (err) {
      console.error('Failed to load admin panel data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleSuspend = async (userId) => {
    setActionLoadingId(userId);
    try {
      const res = await api.put(`/admin/users/${userId}/suspend`);
      if (res.data.success) {
        setUsersList(prev =>
          prev.map(u => u._id === userId ? { ...u, isSuspended: !u.isSuspended } : u)
        );
        alert(res.data.message);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Setup line chart options
  const lineChartData = analytics ? {
    labels: analytics.monthlyRevenue.map(item => item.month),
    datasets: [
      {
        label: 'Platform Revenue (INR)',
        data: analytics.monthlyRevenue.map(item => item.revenue),
        borderColor: '#ef4444', // Red default for admin
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.3,
        fill: true
      }
    ]
  } : null;

  return (
    <div className="flex flex-col md:flex-row gap-8 pb-20">
      
      {/* Sidebar navigation */}
      <aside className="w-full md:w-56 shrink-0 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm space-y-2 self-start">
        <div className="p-3 bg-red-600/10 text-red-600 dark:text-red-400 rounded-xl text-center mb-4">
          <Shield size={24} className="mx-auto mb-1" />
          <h4 className="font-bold text-xs">Admin Console</h4>
          <span className="text-[8px] uppercase tracking-wider font-semibold">Super Administrator</span>
        </div>
        {[
          { id: 'overview', name: 'Overview Stats', icon: Activity },
          { id: 'users', name: 'Manage Users', icon: Users },
          { id: 'restaurants', name: 'Manage Restaurants', icon: Building }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Icon size={16} />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Panels Content */}
      <main className="flex-1 space-y-6">
        
        {/* PANEL: OVERVIEW */}
        {activeTab === 'overview' && analytics && (
          <div className="space-y-6 animate-fadeIn">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Total Users</span>
                <p className="font-bold text-xl">{analytics.counters.totalUsers}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Total Venues</span>
                <p className="font-bold text-xl">{analytics.counters.totalRestaurants}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Total Bookings</span>
                <p className="font-bold text-xl">{analytics.counters.totalBookings}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Kitchen Tickets</span>
                <p className="font-bold text-xl">{analytics.counters.totalOrders}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1 col-span-2 lg:col-span-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Total Revenue</span>
                <p className="font-bold text-xl text-red-500">INR {analytics.counters.totalRevenue}</p>
              </div>
            </div>

            {/* Line chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-2">
                <h4 className="font-bold text-xs text-slate-400 uppercase mb-4">Platform Monthly Revenue Flow</h4>
                <div className="h-64">
                  {lineChartData && <Line data={lineChartData} options={{ responsive: true, maintainAspectRatio: false }} />}
                </div>
              </div>

              {/* Top performing restaurants list */}
              <div className="p-5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-1 space-y-4">
                <h4 className="font-bold text-xs text-slate-400 uppercase">Top 5 Restaurants</h4>
                <div className="space-y-3">
                  {analytics.topRestaurants.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs p-2 rounded-xl bg-slate-50 dark:bg-slate-900">
                      <div>
                        <p className="font-bold text-slate-700 dark:text-slate-200">{item.restaurant?.name || 'Restaurant'}</p>
                        <p className="text-[9px] text-slate-400 mt-0.5">{item.bookingsCount} Reservations</p>
                      </div>
                      <span className="font-bold text-red-500">INR {item.revenue}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PANEL: MANAGE USERS */}
        {activeTab === 'users' && (
          <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-6 animate-fadeIn">
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">User Account Database</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Toggle suspension locks on user accounts.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold">
                    <th className="py-2.5">Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                  {usersList.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/50">
                      <td className="py-3 font-semibold">{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.phone || 'N/A'}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          u.role === 'admin' ? 'bg-red-100 text-red-600' :
                          u.role === 'owner' ? 'bg-amber-100 text-amber-600' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          u.isSuspended ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                        }`}>
                          {u.isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                        </span>
                      </td>
                      <td className="text-right">
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleSuspend(u._id)}
                            disabled={actionLoadingId === u._id}
                            className={`p-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer ${
                              u.isSuspended
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-300 hover:bg-emerald-500 hover:text-white'
                                : 'bg-red-500/10 text-red-500 border-red-300 hover:bg-red-500 hover:text-white'
                            }`}
                          >
                            <Ban size={12} className="inline mr-1" />
                            {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PANEL: MANAGE RESTAURANTS */}
        {activeTab === 'restaurants' && (
          <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-6 animate-fadeIn">
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Restaurant Registries</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Monitor all dining venues registered on the platform.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold">
                    <th className="py-2.5">Restaurant</th>
                    <th>Owner</th>
                    <th>City</th>
                    <th>Rating</th>
                    <th>Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                  {restaurantsList.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/50">
                      <td className="py-3 font-semibold">{r.name}</td>
                      <td>{r.ownerId?.name} ({r.ownerId?.email})</td>
                      <td>
                        <span className="flex items-center gap-1"><MapPin size={12} /> {r.location}</span>
                      </td>
                      <td className="font-bold text-amber-500">
                        <span className="flex items-center gap-0.5"><Star size={12} fill="currentColor" /> {r.averageRating || 'New'}</span>
                      </td>
                      <td>{r.ownerId?.phone || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

    </div>
  );
};

export default AdminDashboard;
