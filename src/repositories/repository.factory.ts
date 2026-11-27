import { IProductRepository } from "./interfaces/product.repository.interface";
import { ICategoryRepository } from "./interfaces/category.repository.interface";
import { ICartRepository } from "./interfaces/cart.repository.interface";
import { IOrderRepository } from "./interfaces/order.repository.interface";
import { IInventoryRepository } from "./interfaces/inventory.repository.interface";
import { ICouponRepository } from "./interfaces/coupon.repository.interface";
import { IUserRepository } from "./interfaces/user.repository.interface";
import { ISettingsRepository } from "./interfaces/settings.repository.interface";
import { IReviewRepository } from "./interfaces/review.repository.interface";
import { IChangeLogRepository } from "./interfaces/changelog.repository.interface";
import { IMerchandisingRepository } from "./interfaces/merchandising.repository.interface";
import { IAddressRepository } from "./interfaces/address.repository.interface";
import { ILeadRepository } from "./interfaces/lead.repository.interface";

import { SupabaseProductRepository } from "./supabase/product.repository";
import { SupabaseCategoryRepository } from "./supabase/category.repository";
import { SupabaseCartRepository } from "./supabase/cart.repository";
import { SupabaseOrderRepository } from "./supabase/order.repository";
import { SupabaseInventoryRepository } from "./supabase/inventory.repository";
import { SupabaseCouponRepository } from "./supabase/coupon.repository";
import { SupabaseUserRepository } from "./supabase/user.repository";
import { SupabaseSettingsRepository } from "./supabase/settings.repository";
import { SupabaseReviewRepository } from "./supabase/review.repository";
import { SupabaseChangeLogRepository } from "./supabase/changelog.repository";
import { SupabaseMerchandisingRepository } from "./supabase/merchandising.repository";
import { SupabaseAddressRepository } from "./supabase/address.repository";
import { SupabaseLeadRepository } from "./supabase/lead.repository";

import { MySqlProductRepository } from "./mysql/product.repository";
import { MySqlCategoryRepository } from "./mysql/category.repository";
import { MySqlCartRepository } from "./mysql/cart.repository";
import { MySqlOrderRepository } from "./mysql/order.repository";
import { MySqlInventoryRepository } from "./mysql/inventory.repository";
import { MySqlCouponRepository } from "./mysql/coupon.repository";
import { MySqlUserRepository } from "./mysql/user.repository";
import { MySqlSettingsRepository } from "./mysql/settings.repository";
import { MySqlReviewRepository } from "./mysql/review.repository";
import { MySqlChangeLogRepository } from "./mysql/changelog.repository";
import { MySqlMerchandisingRepository } from "./mysql/merchandising.repository";
import { MySqlAddressRepository } from "./mysql/address.repository";
import { MySqlLeadRepository } from "./mysql/lead.repository";

/**
 * Which database the repositories talk to, from DB_PROVIDER:
 *   "mysql"    - MySQL / MariaDB via DATABASE_URL or DB_* (e.g. Hostinger hosting)
 *   "supabase" - Supabase Postgres (the default, for existing deployments)
 * An unknown value is a configuration error, never a silent fallback.
 */
function usesMySql(): boolean {
  const provider = (process.env.DB_PROVIDER || "supabase").trim().toLowerCase();
  if (provider !== "mysql" && provider !== "supabase") {
    throw new Error(`Unknown DB_PROVIDER "${provider}". Use "mysql" or "supabase".`);
  }
  return provider === "mysql";
}
export class RepositoryFactory {
  private static overrides = new Map<string, any>();

  static setOverride<T>(key: string, implementation: T) {
    this.overrides.set(key, implementation);
  }

  static clearOverrides() {
    this.overrides.clear();
  }

  static getProductRepository(): IProductRepository {
    return this.overrides.get("ProductRepository") || (usesMySql() ? new MySqlProductRepository() : new SupabaseProductRepository());
  }

  static getCategoryRepository(): ICategoryRepository {
    return this.overrides.get("CategoryRepository") || (usesMySql() ? new MySqlCategoryRepository() : new SupabaseCategoryRepository());
  }

  static getCartRepository(): ICartRepository {
    return this.overrides.get("CartRepository") || (usesMySql() ? new MySqlCartRepository() : new SupabaseCartRepository());
  }

  static getOrderRepository(): IOrderRepository {
    return this.overrides.get("OrderRepository") || (usesMySql() ? new MySqlOrderRepository() : new SupabaseOrderRepository());
  }

  static getInventoryRepository(): IInventoryRepository {
    return this.overrides.get("InventoryRepository") || (usesMySql() ? new MySqlInventoryRepository() : new SupabaseInventoryRepository());
  }

  static getCouponRepository(): ICouponRepository {
    return this.overrides.get("CouponRepository") || (usesMySql() ? new MySqlCouponRepository() : new SupabaseCouponRepository());
  }

  static getUserRepository(): IUserRepository {
    return this.overrides.get("UserRepository") || (usesMySql() ? new MySqlUserRepository() : new SupabaseUserRepository());
  }

  static getSettingsRepository(): ISettingsRepository {
    return this.overrides.get("SettingsRepository") || (usesMySql() ? new MySqlSettingsRepository() : new SupabaseSettingsRepository());
  }

  static getReviewRepository(): IReviewRepository {
    return this.overrides.get("ReviewRepository") || (usesMySql() ? new MySqlReviewRepository() : new SupabaseReviewRepository());
  }

  static getChangeLogRepository(): IChangeLogRepository {
    return this.overrides.get("ChangeLogRepository") || (usesMySql() ? new MySqlChangeLogRepository() : new SupabaseChangeLogRepository());
  }
  static getMerchandisingRepository(): IMerchandisingRepository {
    return this.overrides.get("MerchandisingRepository") || (usesMySql() ? new MySqlMerchandisingRepository() : new SupabaseMerchandisingRepository());
  }

  static getLeadRepository(): ILeadRepository {
    return this.overrides.get("LeadRepository") || (usesMySql() ? new MySqlLeadRepository() : new SupabaseLeadRepository());
  }

  static getAddressRepository(): IAddressRepository {
    return this.overrides.get("AddressRepository") || (usesMySql() ? new MySqlAddressRepository() : new SupabaseAddressRepository());
  }

}
