// API response types

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuthResponse {
  accessToken: string;
  user: import('./models').User;
}

export interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  error?: string;
}

export interface PaymentSessionResponse {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
}

export interface FilterOptions {
  cities: string[];
  equipments: string[];
  priceRange: {
    min: number;
    max: number;
  };
}
