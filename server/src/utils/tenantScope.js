import mongoose from 'mongoose';
import { AppError } from './AppError.js';

/**
 * Validates that a string or ObjectId is a valid MongoDB ObjectId.
 * @param {string | mongoose.Types.ObjectId} id
 * @param {string} [label='resource']
 */
export function assertValidObjectId(id, label = 'resource') {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label} identifier.`, 400, 'INVALID_ID');
  }
}

/**
 * Finds a single tenant-owned document by ID and verified userId.
 * Throws 404 without revealing whether the ID exists under another user.
 */
export async function findOwnedById(Model, id, userId, { select, populate, lean = false, label } = {}) {
  assertValidObjectId(id, label || Model.modelName);
  assertValidObjectId(userId, 'user');

  let query = Model.findOne({ _id: id, userId });
  if (select) query = query.select(select);
  if (populate) query = query.populate(populate);
  if (lean) query = query.lean();

  const doc = await query;
  if (!doc) {
    throw new AppError(`${label || Model.modelName} not found.`, 404, 'RESOURCE_NOT_FOUND');
  }
  return doc;
}

/**
 * Lists tenant-owned documents, enforcing `userId` ownership regardless of caller filters.
 */
export async function findOwnedMany(
  Model,
  userId,
  filter = {},
  { sort = { createdAt: -1 }, limit = 50, skip = 0, select, lean = false } = {}
) {
  assertValidObjectId(userId, 'user');

  const safeFilter = { ...filter };
  delete safeFilter.userId;

  let query = Model.find({ ...safeFilter, userId }).sort(sort).skip(skip).limit(limit);
  if (select) query = query.select(select);
  if (lean) query = query.lean();

  return query;
}

/**
 * Updates a single tenant-owned document by ID and verified userId.
 */
export async function updateOwnedById(Model, id, userId, update, { select, label } = {}) {
  assertValidObjectId(id, label || Model.modelName);
  assertValidObjectId(userId, 'user');

  const safeUpdate = { ...update };
  if (safeUpdate.$set && typeof safeUpdate.$set === 'object') {
    const cleanSet = { ...safeUpdate.$set };
    delete cleanSet.userId;
    safeUpdate.$set = cleanSet;
  }
  delete safeUpdate.userId;

  let query = Model.findOneAndUpdate({ _id: id, userId }, safeUpdate, {
    new: true,
    runValidators: true
  });
  if (select) query = query.select(select);

  const doc = await query;
  if (!doc) {
    throw new AppError(`${label || Model.modelName} not found.`, 404, 'RESOURCE_NOT_FOUND');
  }
  return doc;
}

/**
 * Deletes a single tenant-owned document by ID and verified userId.
 */
export async function deleteOwnedById(Model, id, userId, { label } = {}) {
  assertValidObjectId(id, label || Model.modelName);
  assertValidObjectId(userId, 'user');

  const doc = await Model.findOneAndDelete({ _id: id, userId });
  if (!doc) {
    throw new AppError(`${label || Model.modelName} not found.`, 404, 'RESOURCE_NOT_FOUND');
  }
  return doc;
}
