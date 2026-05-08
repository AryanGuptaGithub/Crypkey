import dbConnect from '@/lib/db';
import ActiveLicense from '@/models/ActiveLicense';
import LicenseRequest from '@/models/LicenseRequest';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    await dbConnect();

    try {
        const body = await req.json();
        const { licenseKey, deviceId } = body;

        if (!licenseKey || !deviceId) {
            return NextResponse.json(
                { error: 'Missing license key or device ID' },
                { status: 400 }
            );
        }

        const cleanKey = licenseKey.trim().toUpperCase();

        // 1. Check if License Request exists and is Approved
        const request = await LicenseRequest.findOne({ generatedKey: cleanKey });

        if (!request) {
            return NextResponse.json(
                { error: 'Invalid license key.' },
                { status: 404 }
            );
        }

        if (request.status !== 'approved') {
            return NextResponse.json(
                { error: 'This license key has not been approved yet.' },
                { status: 403 }
            );
        }

        // 2. Check strict device binding logic
        // The key is intended for the specific device that requested it?
        // Optionally: Enforce request.deviceId === deviceId
        if (request.deviceId !== deviceId) {
            return NextResponse.json(
                { error: 'This license key belongs to a different device.' },
                { status: 401 }
            );
        }

        // 3. Check if already activated (Idempotency)
        const existingActive = await ActiveLicense.findOne({ licenseKey: cleanKey });

        if (existingActive) {
            if (existingActive.deviceId === deviceId) {
                // Already activated on this device, return success
                return NextResponse.json({ success: true, message: 'License already active' });
            } else {
                return NextResponse.json(
                    { error: 'This license key is already in use on another device.' },
                    { status: 409 }
                );
            }
        }

        // 4. Activate
        await ActiveLicense.create({
            licenseKey: cleanKey,
            deviceId,
            userName: request.fullName,
            userEmail: request.email,
            ipAddress: '0.0.0.0' // Can update to read real IP
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Activation Error:', error);
        return NextResponse.json({ error: 'Server Error' }, { status: 500 });
    }
}
