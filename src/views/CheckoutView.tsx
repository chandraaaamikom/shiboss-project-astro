import React from 'react';
import { CartView } from './CartView';

/**
 * `/checkout` is kept as a compatibility URL for old QR/bookmark links.
 * The checkout details (table, name, notes, summary) now live inside Keranjang
 * as one merged Stitch-style flow before the QRIS payment page.
 */
export const CheckoutView: React.FC = () => <CartView />;
