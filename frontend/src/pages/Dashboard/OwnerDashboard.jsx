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
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Calendar,
  DollarSign,
  TrendingUp,
  Award,
  Layers,
  ChefHat,
  Coffee,
  Plus,
  Trash2,
  Edit,
  Check,
  X,
  MapPin,
  Clock,
  Users
} from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';

// Register ChartJS modules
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

const OwnerDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview'); // overview, bookings, kitchen, tables, menu
  
  // Dashboard states
  const [restaurant, setRestaurant] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states (new menu, new table)
  const [menuForm, setMenuForm] = useState({ name: '', price: '', category: 'Main Course', description: '', isVeg: true, isSpicy: false, image: '' });
  const [editingMenuItemId, setEditingMenuItemId] = useState(null);
  const [tableForm, setTableForm] = useState({ tableNumber: '', capacity: 4 });

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Find restaurant owned by current user
      const restRes = await api.get('/restaurants');
      if (restRes.data.success && restRes.data.data.length > 0) {
        const myRest = restRes.data.data[0]; // takes the first restaurant owned
        setRestaurant(myRest);

        // Fetch bookings, orders, tables, menu
        const [bookingsRes, ordersRes, tablesRes, menuRes] = await Promise.all([
          api.get(`/bookings/restaurant/${myRest._id}`),
          api.get(`/orders/restaurant/${myRest._id}`),
          api.get(`/restaurants/${myRest._id}/tables`),
          api.get(`/menus/restaurant/${myRest._id}`)
        ]);

        if (bookingsRes.data.success) setBookings(bookingsRes.data.data);
        if (ordersRes.data.success) setOrders(ordersRes.data.data);
        if (tablesRes.data.success) setTables(tablesRes.data.data);
        if (menuRes.data.success) setMenuItems(menuRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load owner dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Accept/Reject Booking
  const handleBookingAction = async (bookingId, newStatus) => {
    try {
      const res = await api.put(`/bookings/${bookingId}/status`, { status: newStatus });
      if (res.data.success) {
        setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, status: newStatus } : b));
        // Refresh kitchen orders list as well if booking is confirmed
        if (newStatus === 'confirmed') {
          const ordersRes = await api.get(`/orders/restaurant/${restaurant._id}`);
          if (ordersRes.data.success) setOrders(ordersRes.data.data);
        }
      }
    } catch (err) {
      console.error(err);
      alert('Error updating booking status');
    }
  };

  // Kitchen Order progress
  const handleOrderAction = async (orderId, newStatus) => {
    try {
      const res = await api.put(`/orders/${orderId}/status`, { status: newStatus });
      if (res.data.success) {
        setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Tables CRUD
  const handleAddTable = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/restaurants/${restaurant._id}/tables`, tableForm);
      if (res.data.success) {
        setTables(prev => [...prev, res.data.data]);
        setTableForm({ tableNumber: '', capacity: 4 });
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add table');
    }
  };

  const handleDeleteTable = async (tableId) => {
    if (!window.confirm('Delete this table?')) return;
    try {
      const res = await api.delete(`/restaurants/${restaurant._id}/tables/${tableId}`);
      if (res.data.success) {
        setTables(prev => prev.filter(t => t._id !== tableId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Menu CRUD
  const handleAddMenuItem = async (e) => {
    e.preventDefault();
    try {
      if (editingMenuItemId) {
        // Edit mode
        const res = await api.put(`/menus/${editingMenuItemId}`, menuForm);
        if (res.data.success) {
          setMenuItems(prev => prev.map(item => item._id === editingMenuItemId ? res.data.data : item));
          setEditingMenuItemId(null);
          setMenuForm({ name: '', price: '', category: 'Main Course', description: '', isVeg: true, isSpicy: false, image: '' });
        }
      } else {
        // Create mode
        const res = await api.post(`/menus/restaurant/${restaurant._id}`, menuForm);
        if (res.data.success) {
          setMenuItems(prev => [...prev, res.data.data]);
          setMenuForm({ name: '', price: '', category: 'Main Course', description: '', isVeg: true, isSpicy: false, image: '' });
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to manage menu item');
    }
  };

  const handleEditMenuItem = (item) => {
    setEditingMenuItemId(item._id);
    setMenuForm({
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description || '',
      isVeg: item.isVeg,
      isSpicy: item.isSpicy,
      image: item.image || ''
    });
  };

  const handleDeleteMenuItem = async (itemId) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      const res = await api.delete(`/menus/${itemId}`);
      if (res.data.success) {
        setMenuItems(prev => prev.filter(item => item._id !== itemId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="text-center py-20 max-w-md mx-auto space-y-4">
        <Layers size={48} className="mx-auto text-slate-300" />
        <h2 className="text-xl font-bold">Register Restaurant</h2>
        <p className="text-xs text-slate-400">
          You haven't registered your restaurant details yet. Please fill the owner registration profile to activate booking access.
        </p>
        <Link
          to="/profile"
          className="inline-block px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-xl shadow-md"
        >
          Go to Profile Setup
        </Link>
      </div>
    );
  }

  // Calculate quick metrics for Overview
  const totalRevenue = bookings.filter(b => b.paymentStatus === 'paid').reduce((sum, b) => sum + b.totalAmount, 0);
  const occupancyRate = Math.round((bookings.filter(b => b.status === 'confirmed').length / (tables.length || 1)) * 100);
  
  // Setup Chart JS datasets
  const revenueChartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Weekly Sales (INR)',
        data: [12000, 15000, 18000, 14000, 24000, 35000, 29000],
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const dishesChartData = {
    labels: menuItems.slice(0, 4).map(item => item.name),
    datasets: [
      {
        label: 'Popular Dishes Ordering (Qty)',
        data: [25, 40, 15, 30],
        backgroundColor: ['#f59e0b', '#fbbf24', '#fcd34d', '#fde68a'],
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 pb-20">
      
      {/* Dashboard Sidebar Tabs */}
      <aside className="w-full md:w-56 shrink-0 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm space-y-2 self-start">
        <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl text-center mb-4">
          <p className="font-bold text-xs truncate">{restaurant.name}</p>
          <span className="text-[9px] uppercase tracking-wider font-semibold">Restaurant Panel</span>
        </div>
        {[
          { id: 'overview', name: 'Overview', icon: TrendingUp },
          { id: 'bookings', name: 'Bookings', icon: Calendar },
          { id: 'kitchen', name: 'Kitchen Order', icon: ChefHat },
          { id: 'tables', name: 'Tables Plan', icon: Layers },
          { id: 'menu', name: 'Menu Editor', icon: Coffee }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Icon size={16} />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </aside>

      {/* Primary Panels Content */}
      <main className="flex-1 space-y-6">
        
        {/* PANEL: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Daily Bookings</span>
                <p className="font-bold text-xl">{bookings.length}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Total Revenue</span>
                <p className="font-bold text-xl text-amber-500">INR {totalRevenue}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Occupancy Rate</span>
                <p className="font-bold text-xl">{occupancyRate}%</p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Total Tables</span>
                <p className="font-bold text-xl">{tables.length} Tables</p>
              </div>
            </div>

            {/* Charts section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-2">
                <h4 className="font-bold text-xs text-slate-400 uppercase mb-4">Revenue Sales Flow</h4>
                <div className="h-64">
                  <Line data={revenueChartData} options={{ responsive: true, maintainAspectRatio: false }} />
                </div>
              </div>
              <div className="p-5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-1">
                <h4 className="font-bold text-xs text-slate-400 uppercase mb-4">Popular Pre-Orders</h4>
                <div className="h-64 flex justify-center items-center">
                  {menuItems.length > 0 ? (
                    <Doughnut data={dishesChartData} options={{ responsive: true, maintainAspectRatio: false }} />
                  ) : (
                    <span className="text-slate-400 text-xs">No menu items configured</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PANEL: BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-6 animate-fadeIn">
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Seating Reservations</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Approve, deny, or complete bookings requested by platform customers.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold">
                    <th className="py-2.5">Customer</th>
                    <th>Date / Time</th>
                    <th>Guests</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-6 text-slate-400">No booking requests available</td>
                    </tr>
                  ) : (
                    bookings.map((booking) => (
                      <tr key={booking._id} className="hover:bg-slate-50/50">
                        <td className="py-3 font-semibold">{booking.userId?.name}</td>
                        <td>{new Date(booking.bookingDate).toLocaleDateString()} @ {booking.timeSlot}</td>
                        <td>{booking.guestCount} Persons</td>
                        <td className="font-bold text-amber-500">INR {booking.totalAmount}</td>
                        <td>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            booking.status === 'confirmed' ? 'bg-emerald-100 text-emerald-600' :
                            booking.status === 'pending' ? 'bg-amber-100 text-amber-600' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {booking.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="text-right flex items-center justify-end gap-1.5 pt-2">
                          {booking.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleBookingAction(booking._id, 'confirmed')}
                                className="p-1 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
                                title="Accept"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={() => handleBookingAction(booking._id, 'cancelled')}
                                className="p-1 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors"
                                title="Reject"
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}
                          {booking.status === 'confirmed' && (
                            <button
                              onClick={() => handleBookingAction(booking._id, 'completed')}
                              className="px-2 py-1 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-bold"
                            >
                              Serve Table
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PANEL: KITCHEN ORDER TRACKER */}
        {activeTab === 'kitchen' && (
          <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-6 animate-fadeIn">
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Kitchen Pre-Orders</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Track and update food preparations states for arriving guests.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders.length === 0 ? (
                <p className="text-slate-400 text-xs py-4 text-center col-span-2">No active pre-order cooking tickets</p>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord._id}
                    className="p-4 rounded-xl border border-slate-100 dark:border-slate-700 space-y-3 bg-slate-50 dark:bg-slate-900/50"
                  >
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold">Customer: {ord.userId?.name}</span>
                        <span className="text-[9px] text-slate-400 block mt-0.5">Booking timeslot: {ord.bookingId?.timeSlot || 'N/A'}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        ord.status === 'preparing' ? 'bg-orange-100 text-orange-600 animate-pulse' :
                        ord.status === 'ready' ? 'bg-blue-100 text-blue-600' :
                        ord.status === 'served' ? 'bg-emerald-100 text-emerald-600' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {ord.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px] py-1">
                      {ord.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between py-1">
                          <span>{item.name} × {item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <span className="font-bold text-xs">Total: INR {ord.totalAmount}</span>
                      <div className="flex gap-1.5">
                        {ord.status === 'pending' && (
                          <button
                            onClick={() => handleOrderAction(ord._id, 'preparing')}
                            className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-[10px]"
                          >
                            Cook
                          </button>
                        )}
                        {ord.status === 'preparing' && (
                          <button
                            onClick={() => handleOrderAction(ord._id, 'ready')}
                            className="px-2.5 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-bold text-[10px]"
                          >
                            Ready
                          </button>
                        )}
                        {ord.status === 'ready' && (
                          <button
                            onClick={() => handleOrderAction(ord._id, 'served')}
                            className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-bold text-[10px]"
                          >
                            Serve
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* PANEL: TABLES PLAN */}
        {activeTab === 'tables' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
            {/* Tables list */}
            <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-2 space-y-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Restaurant Seating Chart</h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {tables.map((table) => (
                  <div
                    key={table._id}
                    className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-700 text-center relative space-y-1 bg-slate-50 dark:bg-slate-900/50"
                  >
                    <button
                      onClick={() => handleDeleteTable(table._id)}
                      className="absolute top-2 right-2 text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                    <p className="font-bold text-xs text-amber-500">{table.tableNumber}</p>
                    <p className="text-[10px] text-slate-400">{table.capacity} Seats</p>
                    <span className={`inline-block px-1.5 py-0.5 rounded-md text-[8px] font-bold ${
                      table.status === 'available' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'
                    }`}>
                      {table.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Table form */}
            <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-1 space-y-4 text-xs">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Add Table</h3>
              
              <form onSubmit={handleAddTable} className="space-y-4">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">TABLE CODE</label>
                  <input
                    type="text"
                    required
                    value={tableForm.tableNumber}
                    onChange={(e) => setTableForm(prev => ({ ...prev, tableNumber: e.target.value }))}
                    placeholder="E.g., T-10, S-4"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 mb-1">SEATING CAPACITY</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={tableForm.capacity}
                    onChange={(e) => setTableForm(prev => ({ ...prev, capacity: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-md transition-colors cursor-pointer"
                >
                  Create Table
                </button>
              </form>
            </div>
          </div>
        )}

        {/* PANEL: MENU EDITOR */}
        {activeTab === 'menu' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
            {/* Menu Items List */}
            <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-2 space-y-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Menu Listing</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {menuItems.map((item) => (
                  <div
                    key={item._id}
                    className="flex gap-3 p-3 border border-slate-100 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900/50"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover bg-slate-200"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between text-xs">
                      <div>
                        <div className="flex justify-between items-start gap-1">
                          <span className="font-bold truncate">{item.name}</span>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleEditMenuItem(item)}
                              className="text-slate-400 hover:text-amber-500 cursor-pointer"
                            >
                              <Edit size={12} />
                            </button>
                            <button
                              onClick={() => handleDeleteMenuItem(item._id)}
                              className="text-slate-400 hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{item.description}</p>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span className="font-bold text-amber-500">INR {item.price}</span>
                        <span className="text-[9px] text-slate-400">{item.category}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Menu Editor Form */}
            <div className="p-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm lg:col-span-1 space-y-4 text-xs">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                {editingMenuItemId ? 'Edit Dish' : 'Add Dish'}
              </h3>
              
              <form onSubmit={handleAddMenuItem} className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">DISH NAME</label>
                  <input
                    type="text"
                    required
                    value={menuForm.name}
                    onChange={(e) => setMenuForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="E.g., Risotto, Pad Thai"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1">PRICE (INR)</label>
                    <input
                      type="number"
                      required
                      value={menuForm.price}
                      onChange={(e) => setMenuForm(prev => ({ ...prev, price: parseFloat(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-500 mb-1">CATEGORY</label>
                    <select
                      value={menuForm.category}
                      onChange={(e) => setMenuForm(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 focus:outline-none"
                    >
                      <option value="Starters">Starters</option>
                      <option value="Main Course">Main Course</option>
                      <option value="Desserts">Desserts</option>
                      <option value="Drinks">Drinks</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 mb-1">DESCRIPTION</label>
                  <textarea
                    value={menuForm.description}
                    onChange={(e) => setMenuForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Short description..."
                    rows="2"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 focus:outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 mb-1">IMAGE LINK (URL)</label>
                  <input
                    type="text"
                    value={menuForm.image}
                    onChange={(e) => setMenuForm(prev => ({ ...prev, image: e.target.value }))}
                    placeholder="https://images.unsplash.com..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 focus:outline-none"
                  />
                </div>

                <div className="flex gap-4 py-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={menuForm.isVeg}
                      onChange={(e) => setMenuForm(prev => ({ ...prev, isVeg: e.target.checked }))}
                    />
                    <span>Vegetarian</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={menuForm.isSpicy}
                      onChange={(e) => setMenuForm(prev => ({ ...prev, isSpicy: e.target.checked }))}
                    />
                    <span>Spicy</span>
                  </label>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-md transition-colors cursor-pointer"
                  >
                    {editingMenuItemId ? 'Update Dish' : 'Create Dish'}
                  </button>
                  {editingMenuItemId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMenuItemId(null);
                        setMenuForm({ name: '', price: '', category: 'Main Course', description: '', isVeg: true, isSpicy: false, image: '' });
                      }}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}

      </main>

    </div>
  );
};

export default OwnerDashboard;
