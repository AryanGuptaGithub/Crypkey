import mongoose from 'mongoose';

const LicenseRequestSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, index: true },
    phone: { type: String, required: true },

    // Device Info (Captured automatically)
    deviceId: { type: String, required: true },
    deviceName: String,
    deviceModel: String,
    displayMetrics: Object,

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },

    generatedKey: { type: String, unique: true, sparse: true },
    adminNotes: String,

    // Un-revoke request fields
    requestType: {
        type: String,
        enum: ['new', 'unrevoke'],
        default: 'new'
    },
    revokedLicenseKey: String, // Original license key if un-revoke request
    unrevocationReason: String, // User's explanation for un-revocation

    // Email tracking
    emailSent: { type: Boolean, default: false },
    emailSentAt: Date,

    createdAt: { type: Date, default: Date.now }
});

export default mongoose.models.LicenseRequest || mongoose.model('LicenseRequest', LicenseRequestSchema);
