
export interface DetailBlock {
  id: string;
  type: 'text' | 'image';
  content: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  series?: string;
  shortDescription: string;
  details: DetailBlock[];
  images: string[]; // Base64 strings
  createdAt: number;
}

export interface Banner {
  id: string;
  image: string; // Base64 string
  createdAt: number;
}

export interface Series {
  id: string;
  name: string;
  order: number;
}

export interface AdminUser {
  id: string;
  username: string;
  password: string;
  role: 'super_admin' | 'admin';
}

export type ProductInput = Omit<Product, 'id' | 'createdAt'>;

export enum ViewState {
  LOADING = 'LOADING',
  IDLE = 'IDLE',
  ERROR = 'ERROR',
  SUCCESS = 'SUCCESS'
}
