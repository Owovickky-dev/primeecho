/**
 * Order Service
 * Get order by ID and cancel order (Bearer auth)
 */

import { API_CONFIG } from '../../config/api';
import { apiService } from '../api/ApiService';

export interface OrderItem {
  id?: string;
  productId: string;
  name?: string;
  productName?: string;
  quantity: number;
  price: number;
  productImage?: string;
  sellerId?: string;
  sellerName?: string;
  status?: string;
}

export interface Order {
  id: string;
  _id?: string;
  orderNumber?: string;
  items: OrderItem[];
  subtotal?: number;
  tax?: number;
  shipping?: number;
  discount?: number;
  total?: number;
  totalPrice?: number;
  currency?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  orderDate?: string;
  customerName?: string;
  customerEmail?: string;
  shippingAddress?: string;
  paymentMethod?: string;
  deliveryDays?: number;
}

class OrderService {
  /**
   * Get my orders (logged-in user).
   * GET /order — supports array, { orders }, or { data } / { data: { orders } }
   */
  async getMyOrders(): Promise<Order[]> {
    const res = await apiService.get<Order[] | { orders?: Order[]; data?: Order[] | { orders?: Order[] } }>(
      API_CONFIG.ENDPOINTS.ORDER.MY_ORDERS,
      { requireAuth: true }
    );
    if (Array.isArray(res)) return res;
    if (res?.orders && Array.isArray(res.orders)) return res.orders;
    const data = (res as { data?: Order[] | { orders?: Order[] } })?.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && Array.isArray((data as { orders?: Order[] }).orders)) return (data as { orders: Order[] }).orders;
    return [];
  }

  /**
   * Get customers' orders (seller). GET /order/seller
   */
  async getCustomersOrders(): Promise<Order[]> {
    const res = await apiService.get<Order[] | { orders: Order[] }>(
      API_CONFIG.ENDPOINTS.ORDER.CUSTOMERS_ORDERS,
      { requireAuth: true }
    );
    return Array.isArray(res) ? res : res?.orders ?? [];
  }

  /**
   * Get order by ID.
   * GET /order/:orderId
   */
  async getOrderById(orderId: string): Promise<Order> {
    return apiService.get<Order>(API_CONFIG.ENDPOINTS.ORDER.BY_ID(orderId), { requireAuth: true });
  }

  /**
   * Cancel my order (buyer).
   * POST /order/:orderId/cancel
   */
  async cancelOrder(orderId: string): Promise<Order | void> {
    return apiService.post<Order | void>(
      API_CONFIG.ENDPOINTS.ORDER.CANCEL(orderId),
      undefined,
      { requireAuth: true }
    );
  }

  /**
   * Dispute order with reason.
   * POST /order/:orderId/dispute
   * Body: { reason: string }
   */
  async disputeOrder(orderId: string, reason: string): Promise<Order | void> {
    return apiService.post<Order | void>(
      API_CONFIG.ENDPOINTS.ORDER.DISPUTE(orderId),
      { reason },
      { requireAuth: true }
    );
  }

  /**
   * Confirm order delivery (customer).
   * POST /order/:orderId/confirm-delivery
   * Body: { resolution: string } e.g. "replacement", "refund", "received"
   */
  async confirmDelivery(orderId: string, resolution: string): Promise<Order | void> {
    return apiService.post<Order | void>(
      API_CONFIG.ENDPOINTS.ORDER.CONFIRM_DELIVERY(orderId),
      { resolution },
      { requireAuth: true }
    );
  }

  /**
   * Cancel customer order (seller).
   * POST /order/seller/:orderId/cancel
   */
  async cancelCustomerOrder(orderId: string): Promise<Order | void> {
    return apiService.post<Order | void>(
      API_CONFIG.ENDPOINTS.ORDER.SELLER_CANCEL(orderId),
      undefined,
      { requireAuth: true }
    );
  }

  /**
   * Mark customer order as processing (seller).
   * POST /order/seller/:orderId/process
   */
  async markOrderAsProcessing(orderId: string): Promise<Order | void> {
    return apiService.post<Order | void>(
      API_CONFIG.ENDPOINTS.ORDER.SELLER_PROCESS(orderId),
      undefined,
      { requireAuth: true }
    );
  }
}

export const orderService = new OrderService();
