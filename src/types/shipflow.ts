export type CourierType = "steadfast" | "pathao" | "redx" | "paperfly" | "ecourier" | "custom";

export interface CourierKey {
  id: string;
  courier: CourierType;
  label: string;
  apiKey: string;
  secretKey: string;
}

export interface UserProfile {
  id?: number;
  name: string;
  shopName: string;
  email: string;
}
