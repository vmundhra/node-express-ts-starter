import { type QueryFilter, type Model, type Schema, type PopulateOptions } from 'mongoose';

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  populate?: string;
}

export interface PaginatedResult<TDocument> {
  items: TDocument[];
  page: number;
  limit: number;
  totalPages: number;
  totalItems: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

const paginate = <T, M extends Model<T>>(schema: Schema<T, M>): void => {
  schema.static('paginate', async function (filter: QueryFilter<T>, options: PaginationOptions) {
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

    const countQuery = this.countDocuments(filter);
    const dataQuery = this.find(filter).sort(sort).skip(skip).limit(limit);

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
  });
};

export default paginate;
