import mongoose from 'mongoose';

const ActiveLicenseSchema = new mongoose.Schema({
    licenseKey: { type: String, required: true, unique: true },

    // Bound Device
    deviceId: { type: String, required: true, unique: true },

    // User Info (Snapshot)
    userName: String,
    userEmail: String,

    status: { type: String, enum: ['active', 'revoked'], default: 'active' },
    activatedAt: { type: Date, default: Date.now },
    lastValidatedAt: Date,
    ipAddress: String,

    // Un-revoke Request
    unrevokeReason: String,
    unrevokeRequestedAt: Date
});

export default mongoose.models.ActiveLicense || mongoose.model('ActiveLicense', ActiveLicenseSchema);
