/**
 * Create an object composed of the picked object properties
 * @param {Object} object
 * @param {string[]} keys
 * @returns {Object}
 */
const pick = <T extends Record<string, unknown>, K extends keyof T>(
  object: T | null | undefined,
  keys: readonly K[],
): Partial<Pick<T, K>> => {
  return keys.reduce((obj: Partial<Pick<T, K>>, key) => {
    if (object && Object.prototype.hasOwnProperty.call(object, key)) {
      obj[key] = object[key];
    }
    return obj;
  }, {});
};

export default pick;
