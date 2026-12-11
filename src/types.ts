import type { ShibossCategory } from './data/menuCategories';

export type { ShibossCategory };

export type MenuCategory = 'all' | ShibossCategory;

export interface MenuOption {
  id: string;
  name: string;
  priceDelta: number;
}

export interface MenuOptionGroup {
  id: string;
  name: string;
  selection: 'single' | 'multiple';
  required: boolean;
  options: MenuOption[];
}

export interface MenuItem {
  id: string;
  name: string;
  category: ShibossCategory;
  price: number;
  originalPrice?: number;
  description: string;
  image: string;
  badge?: string;
  isPopular?: boolean;
  isBestseller?: boolean;
  optionGroups?: MenuOptionGroup[];
}

export interface SelectedOption {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  priceDelta: number;
}

export interface ItemModifier {
  selections: SelectedOption[];
}

export interface CartItem {
  cartItemId: string;
  item: MenuItem;
  quantity: number;
  modifier?: ItemModifier;
  notes?: string;
  unitPrice: number;
}

export interface ActiveOrder {
  orderId: string;
  databaseId?: string;
  accessToken?: string;
  tableNumber: string;
  customerName?: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: 'qris' | 'cash';
  isPaid: boolean;
  status: 'diterima' | 'menunggu' | 'dikonfirmasi' | 'diracik' | 'diantar' | 'selesai' | 'dibatalkan';
  paymentStatus?: 'menunggu_verifikasi' | 'terverifikasi' | 'ditolak' | 'menunggu_tunai' | 'tunai_lunas';
  createdAt: string;
  kitchenNotes?: string;
  transferProofImage?: string;
  transferProofPath?: string;
  cancellationReason?: string;
}
