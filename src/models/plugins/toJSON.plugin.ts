import mongoose, { type Model, type Schema } from 'mongoose';

/**
 * A mongoose schema plugin which applies the following in the toJSON transform call:
 *  - removes __v, createdAt, updatedAt, and any path that has private: true
 *  - replaces _id with id
 */

interface TransformOptions {
  transform?: (doc: unknown, ret: Record<string, unknown>, options: unknown) => unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const deleteAtPath = (obj: unknown, path: string[], index: number): void => {
  if (!isRecord(obj)) {
    return;
  }

  const key = path[index];
  if (key === undefined) {
    return;
  }

  if (index === path.length - 1) {
    Reflect.deleteProperty(obj, key);
    return;
  }

  const next = obj[key];
  deleteAtPath(next, path, index + 1);
};

const toJSON = <T, M extends Model<T>, TInstanceMethods, TQueryHelpers, TVirtuals, TStaticMethods>(
  schema: Schema<T, M, TInstanceMethods, TQueryHelpers, TVirtuals, TStaticMethods>,
): void => {
  const existingToJSON = (schema.get('toJSON') ?? {}) as TransformOptions;
  const existingTransform = existingToJSON.transform;

  schema.set('toJSON', {
    ...existingToJSON,
    transform(doc: unknown, ret: Record<string, unknown>, options: unknown): unknown {
      Object.keys(schema.paths).forEach((path) => {
        const schemaPath = schema.paths[path];

        // Use optional chaining and clean boolean comparison to avoid truthy/falsy assertion complaints
        if (schemaPath?.options.private === true) {
          deleteAtPath(ret, path.split('.'), 0);
        }
      });

      const id = ret._id as mongoose.Types.ObjectId;
      ret.id = id.toString();

      Reflect.deleteProperty(ret, '_id');
      Reflect.deleteProperty(ret, '__v');
      Reflect.deleteProperty(ret, 'createdAt');
      Reflect.deleteProperty(ret, 'updatedAt');

      if (typeof existingTransform === 'function') {
        return existingTransform(doc, ret, options) ?? ret;
      }
      return ret;
    },
  });
};

export { deleteAtPath };
export default toJSON;
