import { USERS } from '../src/modules/BusinessLogic';

/**
 * 是否為可授權的管理員 PIN（Admin/Manager/Owner 或 isManager=true）
 */
export function isAdminPin(pin: string | undefined | null): boolean {
  if (!pin) return false;
  const user = Object.values(USERS).find((u: any) => u?.pin === pin);
  if (!user) return false;
  return Boolean(user.isManager) || user.role === 'Admin' || user.role === 'Manager' || user.role === 'Owner';
}

