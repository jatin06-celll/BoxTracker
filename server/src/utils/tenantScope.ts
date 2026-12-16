import mongoose, { type Model } from 'mongoose';
import { AppError } from './AppError.js';

export function assertValidObjectId(id: string | mongoose.Types.ObjectId, label = 'resource'): void {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label} identifier.`, 400, 'INVALID_ID');
  }
}

/**
 * Finds a single tenant-owned document by ID and verified userId.
 * Throws 404 without revealing whether the ID exists under another user.
 */
export async function findOwnedById<T>(
  ModelRef: Model<T>,
  id: string | mongoose.Types.ObjectId,
  userId: string | mongoose.Types.ObjectId,
  { select, populate, lean = false, label }: { select?: string; populate?: any; lean?: boolean; label?: string } = {}
): Promise<any> {
  assertValidObjectId(id, label || ModelRef.modelName);
  assertValidObjectId(userId, 'user');

  let query: any = ModelRef.findOne({ _id: id, userId });
  if (select) query = query.select(select);
  if (populate) query = query.populate(populate);
  if (lean) query = query.lean();

  const doc = await query;
  if (!doc) {
    throw new AppError(`${label || ModelRef.modelName} not found.`, 404, 'RESOURCE_NOT_FOUND');
  }
  return doc;
}

export async function findOwnedMany<T>(
  ModelRef: Model<T>,
  userId: string | mongoose.Types.ObjectId,
  filter: Record<string, any> = {},
  {
    sort = { createdAt: -1 },
    limit = 50,
    skip = 0,
    select,
    lean = false
  }: { sort?: Record<string, any>; limit?: number; skip?: number; select?: string; lean?: boolean } = {}
): Promise<any[]> {
  assertValidObjectId(userId, 'user');

  const safeFilter = { ...filter };
  delete safeFilter.userId;

  let query: any = ModelRef.find({ ...safeFilter, userId }).sort(sort).skip(skip).limit(limit);
  if (select) query = query.select(select);
  if (lean) query = query.lean();

  return query;
}

export async function updateOwnedById<T>(
  ModelRef: Model<T>,
  id: string | mongoose.Types.ObjectId,
  userId: string | mongoose.Types.ObjectId,
  update: Record<string, any>,
  { select, label }: { select?: string; label?: string } = {}
): Promise<any> {
  assertValidObjectId(id, label || ModelRef.modelName);
  assertValidObjectId(userId, 'user');

  const safeUpdate = { ...update };
  if (safeUpdate.$set && typeof safeUpdate.$set === 'object') {
    const cleanSet = { ...safeUpdate.$set };
    delete cleanSet.userId;
    safeUpdate.$set = cleanSet;
  }
  delete safeUpdate.userId;

  let query: any = ModelRef.findOneAndUpdate({ _id: id, userId }, safeUpdate as any, {
    new: true,
    runValidators: true
  });
  if (select) query = query.select(select);

  const doc = await query;
  if (!doc) {
    throw new AppError(`${label || ModelRef.modelName} not found.`, 404, 'RESOURCE_NOT_FOUND');
  }
  return doc;
}

export async function deleteOwnedById<T>(
  ModelRef: Model<T>,
  id: string | mongoose.Types.ObjectId,
  userId: string | mongoose.Types.ObjectId,
  { label }: { label?: string } = {}
): Promise<any> {
  assertValidObjectId(id, label || ModelRef.modelName);
  assertValidObjectId(userId, 'user');

  const doc = await ModelRef.findOneAndDelete({ _id: id, userId });
  if (!doc) {
    throw new AppError(`${label || ModelRef.modelName} not found.`, 404, 'RESOURCE_NOT_FOUND');
  }
  return doc;
}
