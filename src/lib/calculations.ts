import { CartItem } from '../types';

export const calculateItemPrice = (item: CartItem): number => {
  return item.price;
};

export const calculateCartSubtotal = (cart: CartItem[]): number => {
  return cart.reduce((sum, item) => {
    return sum + (item.price * item.quantity);
  }, 0);
};

export const calculateTotalAmount = (
  subtotal: number,
  discountType?: 'percentage' | 'fixed',
  discountValue?: number,
  taxEnabled?: boolean,
  taxRate?: number
): number => {
  let finalAmount = subtotal;
  if (discountType === 'percentage' && discountValue) {
    finalAmount = subtotal * (1 - discountValue / 100);
  } else if (discountType === 'fixed' && discountValue) {
    finalAmount = Math.max(0, subtotal - discountValue);
  }
  
  if (taxEnabled && taxRate) {
    const tax = finalAmount * (taxRate / 100);
    finalAmount += tax;
  }
  
  return finalAmount;
};
