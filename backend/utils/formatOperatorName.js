/**
 * Formats an operator user's display name, accounting for parent/branch relationships.
 * Note: Expects operatorUser.parentOperator to be populated (at least with a `name` property) if present.
 * 
 * @param {Object|null|undefined} operatorUser - Populated operator User document or object.
 * @returns {string} Formatted display name (e.g. "Apex Travels" or "Apex Travels > Rajkot Branch").
 */
function formatOperatorDisplayName(operatorUser) {
  if (!operatorUser) return 'Unknown Operator';
  
  if (
    operatorUser.parentOperator &&
    typeof operatorUser.parentOperator === 'object' &&
    operatorUser.parentOperator.name
  ) {
    return `${operatorUser.parentOperator.name} > ${operatorUser.name}`;
  }
  
  return operatorUser.name || 'Unknown Operator';
}

module.exports = { formatOperatorDisplayName };
