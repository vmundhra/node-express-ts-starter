import type { Model, PopulateOptions, QueryFilter } from 'mongoose';

import type { PaginationOptions } from '../schemas';
import type { PaginatedResult } from '../types';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

const paginate = async <
  TRawDocType,
  TQueryHelpers,
  TInstanceMethods,
  TVirtuals,
  THydratedDocumentType,
  TSchema,
  TLeanResultType,
>(
  model: Model<TRawDocType, TQueryHelpers, TInstanceMethods, TVirtuals, THydratedDocumentType, TSchema, TLeanResultType>,
  filter: QueryFilter<TRawDocType>,
  options: PaginationOptions = {},
): Promise<PaginatedResult<THydratedDocumentType>> => {
  const page = Math.max(1, options.page ?? DEFAULT_PAGE);
  const limit = Math.max(1, options.limit ?? DEFAULT_LIMIT);
  const skip = (page - 1) * limit;

  // Resolve sorting rules
  let sort = 'createdAt';

  if (options.sortBy) {
    sort = options.sortBy
      .split(',')
      .map((field) => {
        const [key, order] = field.trim().split(':');
        /* istanbul ignore next -- split() always returns at least one element */
        const safeKey = key ?? '';
        return order === 'desc' ? `-${safeKey}` : safeKey;
      })
      .join(' ');
  }

  const countQuery = model.countDocuments(filter);
  const dataQuery = model.find(filter, null, { lean: false }).sort(sort).skip(skip).limit(limit);

  // Parse dynamic population paths natively
  if (options.populate) {
    options.populate.split(',').forEach((populateOption) => {
      const populateConfig = populateOption
        .split('.')
        .reverse()
        .map((path): PopulateOptions => ({ path }))
        .reduce((acc, current) => ({ ...current, populate: acc }));

      dataQuery.populate(populateConfig);
    });
  }

  const [items, totalItems] = await Promise.all([dataQuery.exec(), countQuery.exec()]);

  return {
    items,
    page,
    limit,
    totalPages: Math.ceil(totalItems / limit),
    totalItems,
  };
};

export default paginate;
