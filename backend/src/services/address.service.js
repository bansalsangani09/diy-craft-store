import mongoose from "mongoose";
import Address from "../models/Address.js";
import AppError from "../utils/AppError.js";
import { checkPincodeServiceability } from "./shipping.service.js";

async function fields(input) {
  const allowed = ["label","fullName","phone","streetLine1","streetLine2","landmark","city","state","postalCode"];
  const data = Object.fromEntries(allowed.filter(k=>typeof input[k]==="string").map(k=>[k,input[k].trim()]));
  if (data.postalCode !== undefined) {
    const zone = await checkPincodeServiceability(data.postalCode);
    if (!zone.serviceable) throw new AppError("Delivery unavailable for this pincode",422,"PINCODE_NOT_SERVICEABLE");
  }
  return {...data,country:"IN"};
}

export async function listAddresses(userId) {
  return Address.find({ user: userId }).sort({ isDefault: -1, createdAt: -1 });
}

export async function createAddress(userId, payload) {
  const existingCount = await Address.countDocuments({ user: userId });
  if (existingCount >= 10) throw new AppError("Maximum ten addresses",409,"ADDRESS_LIMIT");
  const data = await fields(payload);
  const shouldBeDefault = Boolean(payload.isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ user: userId }, { isDefault: false });
  }

  return Address.create({
    ...data,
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

  address.set(await fields(payload));
  await address.validate();
  if (payload.isDefault === true) {
    address.isDefault = true;
    await Address.updateMany({ user: userId, _id: { $ne: addressId } }, { isDefault: false });
  }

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
