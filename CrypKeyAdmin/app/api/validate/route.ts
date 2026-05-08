import dbConnect from '@/lib/db';
import ActiveLicense from '@/models/ActiveLicense';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    await dbConnect();

    try {
        const body = await req.json();
        const { licenseKey, deviceId } = body;

        if (!licenseKey || !deviceId) {
            return NextResponse.json(
                { valid: false, error: 'Missing license key or device ID' },
                { status: 400 }
            );
        }

        const cleanKey = licenseKey.trim().toUpperCase();

        // Find active license
        const license = await ActiveLicense.findOne({
            licenseKey: cleanKey,
            deviceId
        });

        if (!license) {
            return NextResponse.json(
                { valid: false, status: 'not_found', reason: 'License not found' },
                { status: 404 }
            );
        }

        // Check if license is revoked
        if (license.status === 'revoked') {
            return NextResponse.json(
                { valid: false, status: 'revoked', reason: 'License has been revoked by administrator' },
                { status: 403 }
            );
        }

        // License is valid - update last validated timestamp
        await ActiveLicense.updateOne(
            { _id: license._id },
            { lastValidatedAt: new Date() }
        );

        return NextResponse.json({
            valid: true,
            status: 'active',
            message: 'License is valid'
        });

    } catch (error: any) {
        console.error('Validation Error:', error);
        return NextResponse.json(
            { valid: false, error: 'Server Error' },
            { status: 500 }
        );
    }
}
