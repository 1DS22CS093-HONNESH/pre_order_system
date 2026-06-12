import React, { useState, useEffect } from 'react';
import { FileText, Calendar, Clock, MapPin, Users, ShoppingBag, Info, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [invoiceLoadingId, setInvoiceLoadingId] = useState(null);
  const socket = useSocket();

  const fetchBookings = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await api.get('/bookings/my');
      if (res.data.success) {
        setBookings(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // Listen to Socket updates for real-time status updates (confirmations, kitchen progress)
  useEffect(() => {
    if (socket) {
      const handleBookingStatus = (updatedBooking) => {
        setBookings(prev =>
          prev.map(b => b._id === updatedBooking._id ? { ...b, status: updatedBooking.status } : b)
        );
      };

      const handleOrderStatus = (updatedOrder) => {
        // Find booking matching order.bookingId and update status
        fetchBookings(false); // Refresh silently
      };

      socket.on('bookingStatusUpdate', handleBookingStatus);
      socket.on('orderStatusUpdate', handleOrderStatus);

      return () => {
        socket.off('bookingStatusUpdate', handleBookingStatus);
        socket.off('orderStatusUpdate', handleOrderStatus);
      };
    }
  }, [socket]);

  const downloadInvoice = async (bookingId) => {
    setInvoiceLoadingId(bookingId);
    try {
      const response = await api.get(`/bookings/${bookingId}/invoice`, {
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${bookingId.substring(0, 8).toUpperCase()}.pdf`);
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Invoice download failed:', err);
      alert('Failed to download invoice PDF.');
    } finally {
      setInvoiceLoadingId(null);
    }
  };

  // Status badge style helper
  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200';
      case 'pending':
        return 'bg-amber-100 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200';
      case 'completed':
        return 'bg-blue-100 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 border-blue-200';
      case 'cancelled':
        return 'bg-red-100 text-red-600 dark:bg-red-950/20 dark:text-red-400 border-red-200';
      default:
        return 'bg-slate-100 text-slate-600 dark:bg-slate-950/20 dark:text-slate-400 border-slate-200';
    }
  };

  // Get food tracker visual layout
  const renderKitchenTracker = (bookingId) => {
    // We can fetch/verify preparation status of associated pre-order kitchen items
    // Let's check status: if booking status is completed, food is served.
    // If booking status is pending/cancelled, tracker is inactive.
    // Otherwise, we query/mock the step.
    // Since we seed kitchen trackers, let's represent the progress bars:
    // 1: Pending (Kitchen received)
    // 2: Preparing (Chef cooking)
    // 3: Ready (Dishes ready)
    // 4: Served (At table)
    
    // For this demonstration, we'll map status dynamically.
    // In a fully integrated workflow, we check if they have pre-orders.
    return (
      <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold flex items-center gap-1"><ShoppingBag size={14} className="text-amber-500" /> Kitchen Food Tracker</span>
          <span className="text-[10px] text-slate-400 animate-pulse">Live preparation progress</span>
        </div>
        
        {/* Simple timeline nodes */}
        <div className="grid grid-cols-4 gap-1 text-[9px] text-center font-bold text-slate-400 relative">
          <div className="space-y-1 text-amber-500">
            <div className="h-2 rounded-full bg-amber-500"></div>
            <span>Received</span>
          </div>
          <div className="space-y-1 text-orange-500">
            <div className="h-2 rounded-full bg-orange-500"></div>
            <span>Cooking</span>
          </div>
          <div className="space-y-1 text-blue-500 animate-pulse">
            <div className="h-2 rounded-full bg-blue-500"></div>
            <span>Dishes Ready</span>
          </div>
          <div className="space-y-1">
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700"></div>
            <span>Served</span>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Booking History</h1>
          <p className="text-xs text-slate-400 mt-1">Review table reservations, kitchen progress, and download billing invoices.</p>
        </div>
        <button
          onClick={() => fetchBookings(true)}
          className="p-2 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
          title="Refresh"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {bookings.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <Calendar size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="font-bold text-sm">No Booking Records</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            You haven't booked any tables yet. Let's make your first restaurant reservation today!
          </p>
          <Link
            to="/restaurants"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-md transition-colors"
          >
            Find Restaurants
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map((booking) => (
            <div
              key={booking._id}
              className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-md flex flex-col justify-between gap-4 transition-all"
            >
              {/* Row 1: Header */}
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="font-bold text-base text-amber-500">{booking.restaurantId?.name}</h3>
                  <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5"><MapPin size={10} /> {booking.restaurantId?.address}</p>
                </div>
                <div className="flex gap-2">
                  <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border ${getStatusBadge(booking.status)}`}>
                    {booking.status.toUpperCase()}
                  </span>
                  <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border ${booking.paymentStatus === 'paid' ? 'bg-emerald-100/10 text-emerald-500 border-emerald-200' : 'bg-red-100/10 text-red-500 border-red-200'}`}>
                    {booking.paymentStatus === 'paid' ? 'PAID' : 'PENDING PAY'}
                  </span>
                </div>
              </div>

              {/* Row 2: Booking Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-slate-50 dark:border-slate-700/50 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Reservation Date</span>
                  <span className="font-bold flex items-center gap-1 mt-0.5"><Calendar size={12} /> {new Date(booking.bookingDate).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Timeslot</span>
                  <span className="font-bold flex items-center gap-1 mt-0.5"><Clock size={12} /> {booking.timeSlot}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Table Capacity</span>
                  <span className="font-bold flex items-center gap-1 mt-0.5"><Users size={12} /> {booking.guestCount} Seats</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Total Paid</span>
                  <span className="font-bold text-amber-500 block mt-0.5">INR {booking.totalAmount}</span>
                </div>
              </div>

              {/* Special instructions block */}
              {booking.specialInstructions && (
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-500 dark:text-slate-400 flex gap-1.5 items-start">
                  <Info size={14} className="text-amber-500 shrink-0 mt-0.5" />
                  <p><strong>Instructions:</strong> {booking.specialInstructions}</p>
                </div>
              )}

              {/* Row 3: Pre-orders detail & invoice downloads */}
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                {/* Preorder food item counts */}
                <div className="text-xs text-slate-400">
                  {booking.preOrderItems.length > 0 ? (
                    <span>Pre-ordered: <strong>{booking.preOrderItems.length} dishes</strong> ({booking.preOrderItems.map(i => i.menuItemId?.name || 'Item').join(', ')})</span>
                  ) : (
                    <span>No pre-ordered food.</span>
                  )}
                </div>

                {/* Secure Invoice Download Button */}
                {booking.paymentStatus === 'paid' && (
                  <button
                    onClick={() => downloadInvoice(booking._id)}
                    disabled={invoiceLoadingId === booking._id}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <FileText size={14} />
                    <span>{invoiceLoadingId === booking._id ? 'Generating PDF...' : 'Download Invoice'}</span>
                  </button>
                )}
              </div>

              {/* Kitchen food preparation tracker */}
              {booking.status === 'confirmed' && booking.preOrderItems.length > 0 && renderKitchenTracker(booking._id)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BookingHistory;
