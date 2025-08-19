/**
 *
 * @param pennies Amount in pennies
 * @returns {number} Amount converted to pounds with 2 decimal places
 * Example - penniesToPounds(203) = 2.03
 */
export const penniesToPounds = (pennies: number): number => {
  return parseFloat((pennies / 100).toFixed(2));
};
