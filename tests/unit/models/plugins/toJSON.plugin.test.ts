import mongoose from 'mongoose';

import setupTestDB from '../../../utils/setupTestDB';
import { toJSON, deleteAtPath } from '../../../../src/models/plugins';

setupTestDB();

describe('toJSON plugin', () => {
  test('should replace _id and remove __v, createdAt, and updatedAt', async () => {
    const schema = new mongoose.Schema({}, { timestamps: true });
    schema.plugin(toJSON);
    const Model = mongoose.model('ToJSONMetadata', schema);
    const doc = await Model.create({});
    const json = doc.toJSON();

    expect(json).not.toHaveProperty('_id');
    expect(json).toHaveProperty('id', doc._id.toString());
    expect(json).not.toHaveProperty('__v');
    expect(json).not.toHaveProperty('createdAt');
    expect(json).not.toHaveProperty('updatedAt');
  });

  test('should remove any path set as private', () => {
    const schema = new mongoose.Schema({
      public: { type: String },
      private: { type: String, private: true },
    });
    schema.plugin(toJSON);
    const Model = mongoose.model('ToJSONPrivate', schema);
    const doc = new Model({
      public: 'some public value',
      private: 'some private value',
    });
    expect(doc.toJSON()).not.toHaveProperty('private');
    expect(doc.toJSON()).toHaveProperty('public');
  });

  test('should remove any nested paths set as private', () => {
    const schema = new mongoose.Schema({
      public: { type: String },
      nested: {
        private: { type: String, private: true },
      },
    });
    schema.plugin(toJSON);
    const Model = mongoose.model('ToJSONNestedPrivate', schema);
    const doc = new Model({
      public: 'some public value',
      nested: {
        private: 'some nested private value',
      },
    });
    expect(doc.toJSON()).not.toHaveProperty('nested.private');
    expect(doc.toJSON()).toHaveProperty('public');
  });

  test('should handle null nested objects when removing private paths', () => {
    const schema = new mongoose.Schema({
      nested: {
        private: { type: String, private: true },
      },
    });

    schema.plugin(toJSON);

    const Model = mongoose.model('ToJSONNullNested', schema);
    const doc = new Model({ nested: null });

    expect(() => doc.toJSON()).not.toThrow();
  });

  test('should also call the schema toJSON transform function', () => {
    const schema = new mongoose.Schema(
      {
        public: { type: String },
        private: { type: String },
      },
      {
        toJSON: {
          transform: (_doc: unknown, ret: Record<string, unknown>): void => {
            delete ret.private;
          },
        },
      },
    );
    schema.plugin(toJSON);
    const Model = mongoose.model('ToJSONTransform', schema);
    const doc = new Model({
      public: 'some public value',
      private: 'some private value',
    });
    expect(doc.toJSON()).not.toHaveProperty('private');
    expect(doc.toJSON()).toHaveProperty('public');
  });
});

describe('deleteAtPath', () => {
  it('should return when obj is not a record', () => {
    expect(() => {
      deleteAtPath(null, ['user', 'name'], 0);
    }).not.toThrow();
  });

  it('should return when key is undefined', () => {
    expect(() => {
      deleteAtPath({ user: { name: 'John' } }, [], 0);
    }).not.toThrow();
  });
});
