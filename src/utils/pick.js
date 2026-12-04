// Returns a new object containing only the allowed keys that are present in obj.
const pick = (obj = {}, keys = []) =>
  keys.reduce((acc, key) => {
    if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
      acc[key] = obj[key];
    }
    return acc;
  }, {});

module.exports = pick;
