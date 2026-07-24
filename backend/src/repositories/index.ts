import { BaseRepository } from './BaseRepository';
import { User, IUser } from '../models/User';
import { Product, IProduct } from '../models/Product';
import { Order, IOrder } from '../models/Order';
import { Coupon, ICoupon } from '../models/Coupon';
import { Review, IReview } from '../models/Review';
import { Cart, ICart } from '../models/Cart';

export const userRepo = new BaseRepository<IUser>(User);
export const productRepo = new BaseRepository<IProduct>(Product);
export const orderRepo = new BaseRepository<IOrder>(Order);
export const couponRepo = new BaseRepository<ICoupon>(Coupon);
export const reviewRepo = new BaseRepository<IReview>(Review);
export const cartRepo = new BaseRepository<ICart>(Cart);
