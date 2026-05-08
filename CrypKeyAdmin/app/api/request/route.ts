import dbConnect from '@/lib/db';
import { EmailService } from '@/lib/emailService';
import { generateLicenseKey } from '@/lib/licenseUtils';
import ActiveLicense from '@/models/ActiveLicense';
import AdminSetting from '@/models/AdminSetting';
import LicenseRequest from '@/models/LicenseRequest';
import { NextResponse } from 'next/server';

async function generateUniqueKey(): Promise<string> {
    const key = generateLicenseKey();
    const exists = await LicenseRequest.findOne({ generatedKey: key });
    if (exists) return generateUniqueKey();
    return key;
}

export async function POST(req: Request) {
    await dbConnect();

    try {
        const body = await req.json();
        console.log('Received Request Body:', JSON.stringify(body, null, 2));

        let {
            fullName, email, phone, deviceId, deviceName, deviceModel,
            requestType = 'new',
            revokedLicenseKey,
            unrevocationReason
        } = body;

        // Validate input
        if (!deviceId) {
            return NextResponse.json({ error: 'Missing device ID' }, { status: 400 });
        }

        if (requestType !== 'unrevoke' && (!fullName || !email || !phone)) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Handle Un-revoke requests (Manual review recommended, so we skip auto-approval here for safety)
        if (requestType === 'unrevoke') {
            // ... existing unrevoke logic ...
            if (!unrevocationReason) {
                return NextResponse.json({ error: 'Reason is required' }, { status: 400 });
            }

            const license = await ActiveLicense.findOne({ deviceId });
            if (!license) {
                return NextResponse.json({ error: 'No license history found for this device.' }, { status: 404 });
            }

            if (license.status === 'active') {
                return NextResponse.json({ success: true, message: 'License is already active', licenseKey: license.licenseKey });
            }

            if (license.status === 'revoked') {
                license.unrevokeReason = unrevocationReason;
                license.unrevokeRequestedAt = new Date();
                await license.save();

                EmailService.notifyAdminUnrevokeRequest({
                    userName: license.userName || 'Unknown User',
                    userEmail: license.userEmail || 'Unknown Email',
                    deviceName: deviceName || 'Unknown Device',
                    reason: unrevocationReason
                }).catch(err => console.error('Email notification failed:', err));

                return NextResponse.json({ success: true, message: 'Un-revoke request submitted successfully', licenseKey: license.licenseKey });
            }

            return NextResponse.json({ error: 'License status is not revoked' }, { status: 400 });
        }

        // Check if request already exists for this device
        const existing = await LicenseRequest.findOne({
            deviceId,
            status: { $in: ['pending', 'approved'] }
        });

        if (existing) {
            return NextResponse.json(
                { error: 'A request for this device is already pending.', status: existing.status },
                { status: 409 }
            );
        }

        // Check for Auto-Approval
        const settings = await (AdminSetting as any).getSettings();
        const shouldAutoApprove = settings.autoApprove && requestType === 'new';

        let generatedKey = undefined;
        let status = 'pending';
        let emailSent = false;
        let emailSentAt = undefined;

        if (shouldAutoApprove) {
            console.log('🤖 Auto-Approval triggered for:', email);
            generatedKey = await generateUniqueKey();
            status = 'approved';
        }

        try {
            const requestData = {
                fullName,
                email,
                phone,
                deviceId,
                deviceName,
                deviceModel,
                requestType,
                status,
                generatedKey,
                adminNotes: shouldAutoApprove ? '✅ Automatically approved by system' : undefined
            };

            const newRequest = await LicenseRequest.create(requestData);

            if (shouldAutoApprove && generatedKey) {
                // Send email immediately
                try {
                    await EmailService.sendLicenseKeyToUser({
                        fullName,
                        email,
                        licenseKey: generatedKey
                    });

                    // Mark as sent in DB
                    newRequest.emailSent = true;
                    newRequest.emailSentAt = new Date();
                    await newRequest.save();
                    emailSent = true;
                } catch (emailErr) {
                    console.error('❌ Auto-approve email failed:', emailErr);
                }
            } else {
                // Notify admin of new manual request
                EmailService.notifyAdminNewRequest({
                    fullName,
                    email,
                    phone,
                    deviceName: deviceName || 'Unknown Device'
                }).catch(err => console.error('Email notification failed:', err));
            }

            return NextResponse.json({
                success: true,
                id: newRequest._id,
                autoApproved: shouldAutoApprove,
                emailSent
            });

        } catch (err: any) {
            // Index fix logic
            if (err.code === 11000 && err.keyPattern && err.keyPattern.deviceId) {
                console.log('Dropping legacy unique index on deviceId...');
                await LicenseRequest.collection.dropIndex('deviceId_1');
                // Re-run the logic (simplified for retry)
                const newRequest = await LicenseRequest.create({
                    fullName, email, phone, deviceId, deviceName, deviceModel, requestType, status, generatedKey
                });
                return NextResponse.json({ success: true, id: newRequest._id });
            }
            throw err;
        }
    } catch (error: any) {
        console.error('Request Error:', error);
        return NextResponse.json({ error: 'Server Error' }, { status: 500 });
    }
}
