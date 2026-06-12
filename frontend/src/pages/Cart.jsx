import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShoppingBag, CreditCard, Calendar, Users, Clock, Trash2, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const Cart = () => {
  const { cartItems, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [pendingBooking, setPendingBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payLoading, setPayLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPendingBooking = async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/my');
      if (res.data.success) {
        // Find the latest pending booking
        const pending = res.data.data.find(b => b.status === 'pending' && b.paymentStatus === 'pending');
        setPendingBooking(pending);
      }
    } catch (err) {
      console.error('Failed to load pending booking:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingBooking();
  }, []);

  const handlePayment = async () => {
    if (!pendingBooking) return;
    setError('');
    setPayLoading(true);

    try {
      // 1. Initiate checkout on backend
      const checkoutRes = await api.post('/payments/checkout', {
        bookingId: pendingBooking._id
      });

      if (checkoutRes.data.success) {
        const { orderId, amount, currency, keyId, isMock } = checkoutRes.data;

        if (isMock) {
          // Trigger Mock Payment capture automatically
          alert('Razorpay keys not configured. Simulating mock payment transaction.');
          const verifyRes = await api.post('/payments/verify', {
            bookingId: pendingBooking._id,
            razorpayOrderId: orderId,
            razorpayPaymentId: `mock_pay_id_${Date.now()}`,
            razorpaySignature: 'mock_sig_12345',
            isMockCapture: true
          });

          if (verifyRes.data.success) {
            clearCart();
            navigate('/bookings');
          } else {
            setError('Payment simulation verification failed.');
          }
        } else {
          // Real Razorpay modal injection
          const options = {
            key: keyId,
            amount: amount * 100,
            currency: currency,
            name: 'SmartDine Booking',
            description: 'Table Booking & Pre-ordered Meals',
            order_id: orderId,
            handler: async (response) => {
              try {
                const verifyRes = await api.post('/payments/verify', {
                  bookingId: pendingBooking._id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature
                });

                if (verifyRes.data.success) {
                  clearCart();
                  navigate('/bookings');
                }
              } catch (verifyErr) {
                setError('Payment verification failed. Please contact support.');
              }
            },
            prefill: {
              name: user?.name,
              email: user?.email,
            },
            theme: {
              color: '#f59e0b',
            },
          };

          const rzp = new window.Razorpay(options);
          rzp.open();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout failed. Please try again.');
    } finally {
      setPayLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!pendingBooking) return;
    if (!window.confirm('Are you sure you want to cancel this pending reservation?')) return;

    try {
      const res = await api.put(`/bookings/${pendingBooking._id}/status`, { status: 'cancelled' });
      if (res.data.success) {
        clearCart();
        setPendingBooking(null);
        fetchPendingBooking();
      }
    } catch (err) {
      console.error(err);
      setError('Failed to cancel booking.');
    }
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
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Reservation Cart</h1>
        <p className="text-xs text-slate-400 mt-1">Review your table booking details and make secure payments to confirm.</p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs border border-red-100 dark:border-red-900/30">
          {error}
        </div>
      )}

      {!pendingBooking ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
          <ShoppingBag size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="font-bold text-sm">No Pending Bookings</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            You don't have any table reservations awaiting payment. Explore restaurants and select a table slot to begin!
          </p>
          <Link
            to="/restaurants"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-md transition-colors"
          >
            Browse Venues <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left Columns: Booking summary & details */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Table Details */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-md space-y-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                1. Booking Information
              </h3>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 grid grid-cols-2 gap-4 text-xs">
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Restaurant</span>
                  <p className="font-bold text-sm text-amber-500">{pendingBooking.restaurantId?.name}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Date</span>
                  <p className="font-bold flex items-center gap-1 mt-0.5"><Calendar size={12} /> {new Date(pendingBooking.bookingDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Time Slot</span>
                  <p className="font-bold flex items-center gap-1 mt-0.5"><Clock size={12} /> {pendingBooking.timeSlot}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Guests</span>
                  <p className="font-bold flex items-center gap-1 mt-0.5"><Users size={12} /> {pendingBooking.guestCount} Guests</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Table Assigned</span>
                  <p className="font-bold text-slate-500 mt-0.5">{pendingBooking.tableId?.tableNumber || 'Assigned on arrival'}</p>
                </div>
              </div>
            </div>

            {/* Pre-ordered Food list */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-md space-y-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                2. Pre-Ordered Dishes
              </h3>
              
              {pendingBooking.preOrderItems.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No pre-ordered food added. You can pre-order from the restaurant menu screen.</p>
              ) : (
                <div className="space-y-3">
                  {pendingBooking.preOrderItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs p-2.5 rounded-xl border border-slate-50 dark:border-slate-700">
                      <div>
                        <p className="font-bold text-slate-700 dark:text-slate-200">{item.menuItemId?.name || 'Culinary Item'}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">INR {item.price} × {item.quantity}</p>
                      </div>
                      <span className="font-bold text-slate-800 dark:text-slate-100">INR {item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Checkout Billing summary */}
          <div className="md:col-span-1 space-y-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-lg space-y-6 text-xs">
              <h3 className="font-bold text-sm border-b border-slate-50 dark:border-slate-700 pb-2">
                Order Summary
              </h3>

              <div className="space-y-3">
                <div className="flex justify-between text-slate-400">
                  <span>Table Reservation:</span>
                  <span className="text-emerald-500 font-semibold">FREE</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Pre-order Food:</span>
                  <span>INR {pendingBooking.totalAmount}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Taxes (GST 5%):</span>
                  <span>Included</span>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-700 pt-3 flex justify-between font-bold text-sm">
                  <span>Total Payable:</span>
                  <span className="text-amber-500">INR {pendingBooking.totalAmount}</span>
                </div>
              </div>

              <div className="pt-4 space-y-2">
                <button
                  onClick={handlePayment}
                  disabled={payLoading}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <CreditCard size={14} />
                  {payLoading ? 'Processing Checkout...' : 'Pay & Confirm Reservation'}
                </button>

                <button
                  onClick={handleCancelBooking}
                  disabled={payLoading}
                  className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold transition-colors cursor-pointer"
                >
                  Cancel Booking Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
