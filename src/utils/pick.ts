/**
 * Create an object composed of the picked object properties
 * @param {Object} object
 * @param {string[]} keys
 * @returns {Object}
 */
const pick = <T extends Record<string, unknown>>(object: T | null | undefined, keys: (keyof T)[]): Partial<T> => {
  return keys.reduce((obj: Partial<T>, key) => {
    if (object && Object.prototype.hasOwnProperty.call(object, key)) {
      obj[key] = object[key];
    }
    return obj;
  }, {});
};

export default pick;
