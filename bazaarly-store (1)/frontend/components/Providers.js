'use client';
import { Provider } from 'react-redux';
import { store } from '@/lib/store';
import { AuthProvider } from './AuthProvider';
import { CartProvider } from './CartProvider';

// Client-side providers: Redux (RTK Query) + Auth + Cart
export default function Providers({ children }) {
  return (
    <Provider store={store}>
      <AuthProvider>
        <CartProvider>{children}</CartProvider>
      </AuthProvider>
    </Provider>
  );
}
