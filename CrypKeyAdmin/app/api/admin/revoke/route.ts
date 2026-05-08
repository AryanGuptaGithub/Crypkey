import dbConnect from '@/lib/db';
import ActiveLicense from '@/models/ActiveLicense';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    await dbConnect();

    try {
        const body = await req.json();
        const { licenseKey } = body;

        if (!licenseKey) {
            return NextResponse.json(
                { error: 'Missing license key' },
                { status: 400 }
            );
        }

        const cleanKey = licenseKey.trim().toUpperCase();

        // Find and update license status
        const license = await ActiveLicense.findOneAndUpdate(
            { licenseKey: cleanKey },
            { status: 'revoked' },
            { new: true }
        );

        if (!license) {
            return NextResponse.json(
                { error: 'License not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'License revoked successfully',
            license: {
                licenseKey: license.licenseKey,
                deviceId: license.deviceId,
                status: license.status
            }
        });

    } catch (error: any) {
        console.error('Revoke Error:', error);
        return NextResponse.json(
            { error: 'Server Error' },
            { status: 500 }
        );
    }
}
