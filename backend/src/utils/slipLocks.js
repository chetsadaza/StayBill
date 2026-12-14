/**
 * Shared in-memory concurrency lock sets for slip verification across
 * both Admin (billController) and LINE webhook (lineController).
 */
const processingUsers = new Set();
const processingRefs = new Set();
const processingBills = new Set();

module.exports = {
  processingUsers,
  processingRefs,
  processingBills
};
