import dbConnect from '@/lib/db';
import LicenseRequest from '@/models/LicenseRequest';
import { NextResponse } from 'next/server';
import { generateLicenseKey } from '@/lib/licenseUtils';

export async function POST(req: Request) {
    await dbConnect();

    try {
        const { id } = await req.json();

        // Generate unique key
        let licenseKey = generateLicenseKey();

        // Ensure uniqueness (simple check, collision unlikely but good practice)
        let exists = await LicenseRequest.findOne({ generatedKey: licenseKey });
        while (exists) {
            licenseKey = generateLicenseKey();
            exists = await LicenseRequest.findOne({ generatedKey: licenseKey });
        }

        const request = await LicenseRequest.findByIdAndUpdate(
            id,
            {
                status: 'approved',
                generatedKey: licenseKey,
                adminNotes: 'Auto-generated via Admin Dashboard'
            },
            { new: true }
        );

        if (!request) {
            return NextResponse.json({ error: 'Request not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, licenseKey, request });
    } catch (error) {
        return NextResponse.json({ error: 'Server Error' }, { status: 500 });
    }
}
