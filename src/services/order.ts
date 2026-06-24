import { post, get,patch } from './http';
import { CreateOrderRequest, CreateOrderResponse, GetOrdersResponse, GetOrderResponse } from '@/types/order';

export const createOrder = async (data: CreateOrderRequest): Promise<CreateOrderResponse> => {
  const response = await post<CreateOrderResponse>('/orders/create', data);
  return response.data;
};

export const getOrders = async (): Promise<GetOrdersResponse> => {
  const timestamp = new Date().getTime(); // پارامتر تصادفی برای جلوگیری از کش
  const url = `/orders/my-orders?_=${timestamp}`;
  const response = await get<GetOrdersResponse>(url, {
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  });
  return response.data;
};

export const getOrder = async (id: number): Promise<GetOrderResponse> => {
  const response = await get<GetOrderResponse>(`/orders/${id}`);
  return response.data;
};

export const getAllOrders = async (status?: string): Promise<GetOrdersResponse> => {
  const timestamp = new Date().getTime(); // پارامتر تصادفی برای جلوگیری از کش
  const url = status 
    ? `/orders/all-orders?status=${status}&_=${timestamp}` 
    : `/orders/all-orders?_=${timestamp}`;
  const response = await get<GetOrdersResponse>(url, {
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  });
  return response.data;
};

export const updateOrderStatus = async (id: number, status: string): Promise<GetOrderResponse> => {
  const response = await patch<GetOrderResponse>(`/orders/${id}/status`, { status });
  return response.data;
};

export const uploadOrderImage = async (id: number, image: File): Promise<GetOrderResponse> => {
  const formData = new FormData();
  formData.append('image', image);
  const response = await post<GetOrderResponse>(`/orders/${id}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};