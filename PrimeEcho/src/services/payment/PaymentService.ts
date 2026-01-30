/**
 * Payment Service
 * Handles payments, orders, and transactions (Stripe payment intents)
 */

import { API_CONFIG } from '../../config/api';

export interface PaymentMethod {
  id: string;
  type: 'card' | 'paypal' | 'apple_pay' | 'google_pay' | 'bank_transfer';
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  isDefault: boolean;
  billingAddress?: Address;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface CartItem {
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  sellerId: string;
  sellerName: string;
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  currency: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  currency: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  paymentMethod: PaymentMethod;
  shippingAddress: Address;
  billingAddress: Address;
  trackingNumber?: string;
  estimatedDelivery?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  sellerId: string;
  sellerName: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
}

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'cancelled';
  paymentMethodId?: string;
  clientSecret?: string;
}

export interface Transaction {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  type: 'charge' | 'refund' | 'payout';
  status: 'pending' | 'completed' | 'failed';
  paymentMethod: string;
  createdAt: string;
}

class PaymentService {
  private baseUrl = API_CONFIG.BASE_URL;

  /**
   * Get user's cart
   */
  async getCart(): Promise<Cart> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/cart`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Add item to cart
   */
  async addToCart(productId: string, quantity: number = 1): Promise<Cart> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId, quantity }),
    });
    return response.json();
  }

  /**
   * Update cart item quantity
   */
  async updateCartItem(itemId: string, quantity: number): Promise<Cart> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/cart/items/${itemId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ quantity }),
    });
    return response.json();
  }

  /**
   * Remove item from cart
   */
  async removeFromCart(itemId: string): Promise<Cart> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/cart/items/${itemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Clear cart
   */
  async clearCart(): Promise<void> {
    const token = await this.getToken();
    await fetch(`${this.baseUrl}/cart`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Apply discount code
   */
  async applyDiscountCode(code: string): Promise<{ discount: number; message: string }> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/cart/discount`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    });
    return response.json();
  }

  /**
   * Get payment methods
   */
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/payment-methods`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Add payment method
   */
  async addPaymentMethod(data: {
    type: 'card' | 'paypal' | 'apple_pay' | 'google_pay';
    cardNumber?: string;
    expiryMonth?: number;
    expiryYear?: number;
    cvv?: string;
    billingAddress?: Address;
  }): Promise<PaymentMethod> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/payment-methods`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  /**
   * Delete payment method
   */
  async deletePaymentMethod(paymentMethodId: string): Promise<void> {
    const token = await this.getToken();
    await fetch(`${this.baseUrl}/payment-methods/${paymentMethodId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Set default payment method
   */
  async setDefaultPaymentMethod(paymentMethodId: string): Promise<void> {
    const token = await this.getToken();
    await fetch(`${this.baseUrl}/payment-methods/${paymentMethodId}/default`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Create Stripe payment intent (amount in cents for Stripe)
   */
  async createPaymentIntent(data: {
    amount: number;
    currency: string;
    paymentMethodId?: string;
    shippingAddress: Address;
    billingAddress?: Address;
  }): Promise<PaymentIntent> {
    const token = await this.getToken();
    const url = `${this.baseUrl}${API_CONFIG.ENDPOINTS.PAYMENT.PAYMENT_INTENTS}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Failed to create payment intent');
    }
    return response.json();
  }

  /**
   * Confirm Stripe payment
   */
  async confirmPayment(paymentIntentId: string, paymentMethodId?: string): Promise<Order> {
    const token = await this.getToken();
    const url = `${this.baseUrl}${API_CONFIG.ENDPOINTS.PAYMENT.PAYMENT_INTENT_CONFIRM(paymentIntentId)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ paymentMethodId }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Payment failed');
    }
    return response.json();
  }

  /**
   * Create order from cart
   */
  async createOrder(data: {
    shippingAddress: Address;
    billingAddress?: Address;
    paymentMethodId: string;
    discountCode?: string;
  }): Promise<Order> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  /**
   * Create a quick order for a single product (Buy Now)
   */
  async createQuickOrder(productId: string): Promise<{ orderId: string }> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/orders/quick-buy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId }),
    });
    return response.json();
  }

  /**
   * Get user orders
   */
  async getOrders(page: number = 1, limit: number = 20, status?: string): Promise<{
    orders: Order[];
    total: number;
    page: number;
    limit: number;
  }> {
    const token = await this.getToken();
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (status) params.append('status', status);

    const response = await fetch(`${this.baseUrl}/orders?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Get order by ID
   */
  async getOrder(orderId: string): Promise<Order> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/orders/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Cancel order
   */
  async cancelOrder(orderId: string, reason?: string): Promise<Order> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    });
    return response.json();
  }

  /**
   * Request refund
   */
  async requestRefund(orderId: string, reason: string, items?: string[]): Promise<Transaction> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/orders/${orderId}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason, items }),
    });
    return response.json();
  }

  /**
   * Get transactions
   */
  async getTransactions(page: number = 1, limit: number = 20): Promise<{
    transactions: Transaction[];
    total: number;
    page: number;
    limit: number;
  }> {
    const token = await this.getToken();
    const response = await fetch(
      `${this.baseUrl}/transactions?page=${page}&limit=${limit}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  }

  /**
   * Unlock premium content with payment
   */
  async unlockPremiumContent(contentId: string, paymentMethodId?: string): Promise<{
    unlocked: boolean;
    transactionId: string;
    accessGranted: boolean;
  }> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl.replace('/payments', '/content')}/premium-content/${contentId}/unlock`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ paymentMethodId }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to unlock premium content');
    }
    
    return response.json();
  }

  /**
   * Check premium content access
   */
  async checkPremiumContentAccess(contentId: string): Promise<{
    hasAccess: boolean;
    unlockedAt?: string;
  }> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl.replace('/payments', '/content')}/premium-content/${contentId}/access`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to check access');
    }
    
    return response.json();
  }

  /**
   * Get authentication token
   */
  private async getToken(): Promise<string> {
    // Implementation to get token from secure storage
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const token = await AsyncStorage.getItem('@TradeWave:authToken');
      return token || '';
    } catch {
    return '';
    }
  }
}

export const paymentService = new PaymentService();

