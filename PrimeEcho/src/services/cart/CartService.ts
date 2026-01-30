/**
 * Cart Service
 * Handles cart operations via API (Bearer auth, DELETE /cart/ with optional body)
 */

import { API_CONFIG } from '../../config/api';
import { apiService } from '../api/ApiService';

export interface CartItem {
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  sellerId: string;
  sellerName: string;
  itemId?: string; // Optional item ID for cart operations
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  currency?: string;
}

const CART_ENDPOINT = API_CONFIG.ENDPOINTS.CART.CART;

class CartService {
  /**
   * Get cart
   */
  async getCart(): Promise<Cart> {
    return apiService.get<Cart>(CART_ENDPOINT, { requireAuth: true });
  }

  /**
   * Remove item from cart.
   * DELETE /cart/ with body { productId, quantity } (quantity 0 = remove line).
   */
  async removeItem(productId: string, quantity: number = 0): Promise<void> {
    await apiService.delete(CART_ENDPOINT, { productId, quantity }, { requireAuth: true });
  }

  /**
   * Set item quantity in cart.
   * DELETE /cart/ with body { productId, quantity } (same endpoint, quantity > 0).
   */
  async updateItemQuantity(productId: string, quantity: number): Promise<void> {
    await apiService.delete(CART_ENDPOINT, { productId, quantity }, { requireAuth: true });
  }

  /**
   * Clear entire cart.
   * DELETE /cart/ with no body.
   */
  async clearCart(): Promise<void> {
    await apiService.delete(CART_ENDPOINT, undefined, { requireAuth: true });
  }
}

export const cartService = new CartService();
