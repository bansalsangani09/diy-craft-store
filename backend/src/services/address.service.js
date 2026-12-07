import mongoose from "mongoose";
import Address from "../models/Address.js";
import AppError from "../utils/AppError.js";

export async function listAddresses(userId) {
  return Address.find({ user: userId }).sort({ isDefault: -1, createdAt: -1 });
}

export async function createAddress(userId, payload) {
  const existingCount = await Address.countDocuments({ user: userId });
  const shouldBeDefault = Boolean(payload.isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ user: userId }, { isDefault: false });
  }

  return Address.create({
    ...payload,
    user: userId,
    isDefault: shouldBeDefault,
  });
}

export async function updateAddress(userId, addressId, payload) {
  if (!mongoose.isValidObjectId(addressId)) {
    throw new AppError("Invalid address ID", 400);
  }

  const address = await Address.findOne({ _id: addressId, user: userId });
  if (!address) {
    throw new AppError("Address not found", 404);
  }

  if (payload.isDefault) {
    await Address.updateMany({ user: userId, _id: { $ne: addressId } }, { isDefault: false });
  }

  Object.assign(address, payload);
  await address.save();
  return address;
}

export async function deleteAddress(userId, addressId) {
  if (!mongoose.isValidObjectId(addressId)) {
    throw new AppError("Invalid address ID", 400);
  }

  const address = await Address.findOneAndDelete({ _id: addressId, user: userId });
  if (!address) {
    throw new AppError("Address not found", 404);
  }

  if (address.isDefault) {
    const nextAddress = await Address.findOne({ user: userId }).sort({ createdAt: -1 });
    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  return address;
}
