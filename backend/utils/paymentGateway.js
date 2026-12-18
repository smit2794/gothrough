/**
 * Demo payment gateway abstraction for operator wallet top-ups.
 * Replace createTopup() implementation when integrating a live gateway (e.g. Razorpay).
 */
async function createTopup(amount, operatorId) {
  return {
    success: true,
    gatewayRef: `FAKE-${Date.now()}`,
    provider: 'demo_gateway',
    amount: Number(amount),
    operatorId: operatorId ? operatorId.toString() : '',
  };
}

module.exports = { createTopup };
