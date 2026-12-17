import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";

export async function getWishlist(userId) {
  const user = await User.findById(userId).populate({
    path: "wishlist",
    match: { isActive: true },
  });
  return user?.wishlist || [];
}

export async function addToWishlist(userId, productId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const user = await User.findOneAndUpdate(
    { _id:userId, $or:[{wishlist: product._id},{"wishlist.99":{$exists:false}}] },
    { $addToSet: { wishlist: product._id } },
    { new: true }
  ).populate({ path: "wishlist", match: { isActive: true } });

  if (!user) throw new AppError("Wishlist limit reached",409,"WISHLIST_LIMIT");
  return user.wishlist || [];
}

export async function removeFromWishlist(userId, productId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { wishlist: productId } },
    { new: true }
  ).populate({ path: "wishlist", match: { isActive: true } });

  return user.wishlist || [];
}
