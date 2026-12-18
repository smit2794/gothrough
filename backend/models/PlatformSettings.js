const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema({
  platformFeePercentage: {
    type: Number,
    default: 5.0,
  },
  maintenanceMode: {
    type: Boolean,
    default: false,
  },
  bannedItemTypes: {
    type: [String],
    default: ['Explosives', 'Flammable Liquids', 'Hazardous Chemicals', 'Illegal Substances'],
  },
  maxParcelWeightKg: {
    type: Number,
    default: 50,
  },
  defaultCancellationFee: {
    type: Number,
    default: 20,
  },
  minWalletBalance: {
    type: Number,
    default: 100,
  },
  announcementBanner: {
    text: { type: String, default: '' },
    active: { type: Boolean, default: false },
  },
}, { timestamps: true });

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
