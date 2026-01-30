/**
 * API Configuration
 * Central configuration for API endpoints
 */

// Helper function for call initiate endpoint
const getCallInitiateEndpoint = (userId: string): string => {
  return '/call/' + userId;
};

export const API_CONFIG = {
  BASE_URL: 'https://tradewave-server.onrender.com/v1',
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      RESET_PASSWORD: '/auth/reset-password',
      VERIFY_EMAIL: '/auth/verify-email',
    },
    USER: {
      ME: '/user/me',
      PROFILE: '/user/me',
      UPDATE_PROFILE: '/update-profile',
      FEED: '/user/feed',
      VIEW_PAGE: (username: string) => `/${username}/view-page`,
      FOLLOW: (userId: string) => `/user/${userId}/follow`,
      UNFOLLOW: (userId: string) => `/user/${userId}/unfollow`,
      FOLLOWERS: (userId: string) => `/user/${userId}/followers`,
      FOLLOWING: (userId: string) => `/user/${userId}/following`,
      STATS: '/users/me/stats',
      PREFERENCES: '/users/me/preferences',
      AVATAR: '/users/me/avatar',
      PASSWORD: '/users/me/password',
      CREATE_CONTENT: '/user/create-content',
      UPDATE_CONTENT: (id: string) => `/user/update-content/${id}`,
      CREATE_PRODUCT: '/user/create-product',
      UPDATE_PRODUCT: (id: string) => `/user/update-product/${id}`,
      MY_PRODUCTS: '/user/products', // GET All Products
      MY_POSTS: '/user/my-posts',
    },
    CALL: {
      INITIATE: '/call/initiate',
      ACCEPT: '/call/accept',
      END: '/call/end',
      HISTORY: '/call/history',
    },
    CART: {
      CART: '/cart',
    },
    ORDER: {
      MY_ORDERS: '/order',
      CUSTOMERS_ORDERS: '/order/seller',
      BY_ID: (orderId: string) => `/order/${orderId}`,
      CANCEL: (orderId: string) => `/order/${orderId}/cancel`,
      DISPUTE: (orderId: string) => `/order/${orderId}/dispute`,
      CONFIRM_DELIVERY: (orderId: string) => `/order/${orderId}/confirm-delivery`,
      SELLER_CANCEL: (orderId: string) => `/order/seller/${orderId}/cancel`,
      SELLER_PROCESS: (orderId: string) => `/order/seller/${orderId}/process`,
    },
    STORIES: {
      LIST: '/stories',
      CREATE: '/stories/create',
      VIEWERS: (storyId: string) => `/stories/${storyId}/viewers`,
    },
    PAYMENT: {
      PAYMENT_INTENTS: '/payment-intents',
      PAYMENT_INTENT_CONFIRM: (id: string) => `/payment-intents/${id}/confirm`,
      PAYMENT_METHODS: '/payment-methods',
    },
    PRODUCT: {
      GET_BY_ID: (id: string) => `/product/${id}`,
    },
  },
  TIMEOUT: 8700000, // 45 seconds network timeout for requests
};

