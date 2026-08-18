const User = require('../models/User');

/**
 * Returns an array of operator User IDs belonging to the company scope.
 * 
 * Logic:
 * 1. If user has no parent (user.parentOperator is null): user IS the parent / standalone operator.
 *    Company scope includes [userId, ...all branch IDs where parentOperator === userId].
 * 2. If user is a branch (user.parentOperator is set):
 *    Company scope includes [parentOperatorId, ...all sibling branch IDs where parentOperator === parentOperatorId].
 * 
 * Standalone operators (no parent, no branches) get an array containing JUST [userId].
 * 
 * @param {string} userId - The requesting operator user's ObjectId or string ID.
 * @returns {Promise<Array<string>>} Array of user ID strings within the company scope.
 */
async function getOperatorScopeIds(userId) {
  if (!userId) return [];

  try {
    const user = await User.findById(userId).select('_id parentOperator role');
    if (!user) return [userId.toString()];

    // Determine the top-level parent ID
    const parentId = user.parentOperator ? user.parentOperator.toString() : user._id.toString();

    // Find all branches belonging to this top-level parent
    const branches = await User.find({ parentOperator: parentId }).select('_id');
    const branchIds = branches.map((b) => b._id.toString());

    // Combine parent ID and all branch IDs into a unique list
    const scopeSet = new Set([parentId, ...branchIds]);
    return Array.from(scopeSet);
  } catch (err) {
    console.error('Error in getOperatorScopeIds:', err);
    return [userId.toString()];
  }
}

module.exports = { getOperatorScopeIds };
