// types/index.ts

export interface FieldType {
  id: string;
  name: string;
  type: 'text' | 'password' | 'email' | 'url' | 'number' | 'phone' | 'date' | 'textarea' | 'boolean';
}

export interface Field {
  id: string;
  name: string;
  type: string;
  value: string;
}

export interface Section {
  id: string;
  title: string;
  fields: Field[];
}

export interface Item {
  id: string;
  title: string;
  icon: string;
  iconType?: 'emoji' | 'image' | 'icon' | 'brand';
  imageUri?: string;
  sections: Section[];
  customColor?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  iconType?: 'emoji' | 'image' | 'icon' | 'brand';
  imageUri?: string;
  items: Item[];
  createdAt: number;
  customColor?: string; // User-selected color for category card
}

export type Screen = 'home' | 'categoryDetail' | 'itemDetail';

export interface AppState {
  currentScreen: Screen;
  selectedCategory: Category | null;
  selectedItem: Item | null;
}