export interface CreateOrderRequest {
  carrier_type_id: number;
  address_id: number;
  is_same_day_delivery: boolean;
  description: string;
  carrier_type_text?: string;
  packages: Array<{
    package_id: number;
    quantity: number;
    packaging_quantity: number;
  }>;
}

export interface Order {
  id: number;
  user: number;
  user_mobile: string;
  user_first_name: string;
  user_last_name: string;
  carrier_type_title: string;
  carrier_type_text_display: string;
  address_details: string;
  is_same_day_delivery: boolean;
  status: string;
  payment_status: string;
  description: string;
  packages: Array<{
    package_id: number;
    package_name: string;
    quantity: number;
    packaging_quantity: number;
  }>;
  carrier: null | {
    id: number;
    mobile: string;
    profile: {
      first_name: string;
      last_name: string;
      mobile: string;
      verified_phone: boolean;
      roles: Array<{ id: number; name: string }>;
    };
  };
  images: Array<{ image: string }>;
  total_amount: string;
  created_at: string;
  updated_at: string;
}

export interface CreateOrderResponse {
  message: string;
  status: number;
  data: Order;
}

export interface GetOrdersResponse {
  message: string;
  status: number;
  data: Order[];
}

export interface GetOrderResponse {
  message: string;
  status: number;
  data: Order;
}