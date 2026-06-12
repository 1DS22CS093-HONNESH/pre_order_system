import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    let socketInstance = null;

    if (user) {
      const token = localStorage.getItem('token');
      socketInstance = io(window.location.origin, {
        auth: { token },
        query: { token }
      });

      setSocket(socketInstance);
      console.log('Socket initialized.');

      socketInstance.on('connect', () => {
        console.log('Connected to real-time socket server.');
      });

      socketInstance.on('disconnect', () => {
        console.log('Disconnected from socket server.');
      });
    } else {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
    }

    return () => {
      if (socketInstance) {
        socketInstance.disconnect();
      }
    };
  }, [user]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
export default SocketContext;
