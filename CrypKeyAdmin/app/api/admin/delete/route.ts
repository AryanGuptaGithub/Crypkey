import dbConnect from '@/lib/db';
import ActiveLicense from '@/models/ActiveLicense';
import LicenseRequest from '@/models/LicenseRequest';
import { NextResponse } from 'next/server';

export async function DELETE(req: Request) {
    await dbConnect();

    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json(
                { error: 'Missing request ID' },
                { status: 400 }
            );
        }

        // Find the request to get the deviceId
        const request = await LicenseRequest.findById(id);

        if (!request) {
            return NextResponse.json(
                { error: 'License request not found' },
                { status: 404 }
            );
        }

        const deviceId = request.deviceId;
        const generatedKey = request.generatedKey;

        // 1. Delete the License Request
        await LicenseRequest.findByIdAndDelete(id);

        // 2. Delete the Active License (if exists)
        // Check both deviceId AND generatedKey to be thorough
        if (deviceId || generatedKey) {
            const query: any = { $or: [] };
            if (deviceId) query.$or.push({ deviceId });
            if (generatedKey) query.$or.push({ licenseKey: generatedKey });

            if (query.$or.length > 0) {
                await ActiveLicense.deleteMany(query);
            }
        }

        return NextResponse.json({
            success: true,
            message: 'License and request deleted successfully'
        });

    } catch (error: any) {
        console.error('Delete License Error:', error);
        return NextResponse.json(
            { error: 'Server Error' },
            { status: 500 }
        );
    }
}
