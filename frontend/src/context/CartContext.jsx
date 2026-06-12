import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [cartRestaurantId, setCartRestaurantId] = useState(() => {
    return localStorage.getItem('cartRestaurantId') || null;
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
    if (cartRestaurantId) {
      localStorage.setItem('cartRestaurantId', cartRestaurantId);
    } else {
      localStorage.removeItem('cartRestaurantId');
    }
  }, [cartItems, cartRestaurantId]);

  const addToCart = (item, restaurantId) => {
    // If adding item from a different restaurant, clear cart first
    if (cartRestaurantId && cartRestaurantId !== restaurantId) {
      if (window.confirm("Adding items from another restaurant will clear your current cart. Proceed?")) {
        setCartItems([{ ...item, quantity: 1 }]);
        setCartRestaurantId(restaurantId);
      }
      return;
    }

    if (!cartRestaurantId) {
      setCartRestaurantId(restaurantId);
    }

    setCartItems((prevItems) => {
      const existing = prevItems.find((i) => i.menuItemId === item.menuItemId);
      if (existing) {
        return prevItems.map((i) =>
          i.menuItemId === item.menuItemId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prevItems, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (menuItemId) => {
    setCartItems((prevItems) => {
      const updated = prevItems.filter((i) => i.menuItemId !== menuItemId);
      if (updated.length === 0) {
        setCartRestaurantId(null);
      }
      return updated;
    });
  };

  const updateQuantity = (menuItemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(menuItemId);
      return;
    }
    setCartItems((prevItems) =>
      prevItems.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => {
    setCartItems([]);
    setCartRestaurantId(null);
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider value={{
      cartItems,
      cartRestaurantId,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartTotal
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
export default CartContext;
