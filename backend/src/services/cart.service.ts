import { Cart, ICartItem } from '../models/Cart';
import { Product } from '../models/Product';
import { ApiError } from '../utils/ApiError';

export async function getOrCreateCart(userId?: string, guestId?: string) {
  if (!userId && !guestId) throw ApiError.badRequest('Missing cart identity');
  const filter = userId ? { user: userId } : { guestId };
  let cart = await Cart.findOne(filter);
  if (!cart) cart = await Cart.create(userId ? { user: userId, items: [] } : { guestId, items: [] });
  return cart;
}

export interface PricedCartItem {
  product: string;
  name: string;
  slug: string;
  image?: string;
  variantSku?: string;
  variantLabel?: string;
  price: number;
  mrp: number;
  quantity: number;
  stock: number;
  store: string;
  storeName?: string;
}

/** Resolves live prices/stock for cart items and drops products that no longer exist. */
export async function priceCart(items: ICartItem[]): Promise<{ items: PricedCartItem[]; subtotal: number }> {
  const priced: PricedCartItem[] = [];
  for (const item of items) {
    const product = await Product.findById(item.product).populate<{ store: { _id: unknown; name: string } }>('store', 'name');
    if (!product || !product.isActive || product.deletedAt) continue;
    let price = product.basePrice;
    let mrp = product.mrp;
    let stock = product.stock;
    let variantLabel: string | undefined;
    if (item.variantSku) {
      const variant = product.variants.find((v) => v.sku === item.variantSku);
      if (!variant) continue;
      price = variant.price; mrp = variant.mrp; stock = variant.stock;
      variantLabel = variant.attributes.map((a) => `${a.name}: ${a.value}`).join(', ');
    }
    priced.push({
      product: String(product._id),
      name: product.name,
      slug: product.slug,
      image: product.images[0],
      variantSku: item.variantSku,
      variantLabel,
      price, mrp,
      quantity: item.quantity,
      stock,
      store: String(product.store._id),
      storeName: product.store.name,
    });
  }
  const subtotal = priced.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items: priced, subtotal: Math.round(subtotal * 100) / 100 };
}

export async function mergeGuestCart(userId: string, guestId: string): Promise<void> {
  const guestCart = await Cart.findOne({ guestId });
  if (!guestCart || guestCart.items.length === 0) return;
  const userCart = await getOrCreateCart(userId);
  for (const item of guestCart.items) {
    const existing = userCart.items.find(
      (i) => String(i.product) === String(item.product) && i.variantSku === item.variantSku
    );
    if (existing) existing.quantity = Math.min(existing.quantity + item.quantity, 10);
    else userCart.items.push(item);
  }
  await userCart.save();
  await guestCart.deleteOne();
}
