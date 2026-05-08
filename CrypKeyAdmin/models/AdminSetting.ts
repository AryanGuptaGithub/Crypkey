import mongoose from 'mongoose';

const AdminSettingSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        default: 'system_settings'
    },
    autoApprove: {
        type: Boolean,
        default: false
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Add a static method to get or create settings
AdminSettingSchema.statics.getSettings = async function () {
    let settings = await this.findOne({ key: 'system_settings' });
    if (!settings) {
        settings = await this.create({ key: 'system_settings', autoApprove: false });
    }
    return settings;
};

export default mongoose.models.AdminSetting || mongoose.model('AdminSetting', AdminSettingSchema);
