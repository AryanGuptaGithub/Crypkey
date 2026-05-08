import dbConnect from '@/lib/db';
import ActiveLicense from '@/models/ActiveLicense';
import LicenseRequest from '@/models/LicenseRequest';
import { NextResponse } from 'next/server';

export async function GET() {
    await dbConnect();

    try {
        const requests = await LicenseRequest.find({}).sort({ createdAt: -1 }).lean();

        // Enhance requests with current license status
        const enhancedRequests = await Promise.all(requests.map(async (req: any) => {
            if (req.status === 'approved' && req.generatedKey) {
                const activeLicense = await ActiveLicense.findOne({ licenseKey: req.generatedKey });
                return {
                    ...req,
                    licenseStatus: activeLicense ? activeLicense.status : 'unknown',
                    unrevokeRequest: activeLicense?.unrevokeReason ? {
                        reason: activeLicense.unrevokeReason,
                        date: activeLicense.unrevokeRequestedAt
                    } : null
                };
            }
            return req;
        }));

        return NextResponse.json(enhancedRequests);
    } catch (error) {
        return NextResponse.json({ error: 'Server Error' }, { status: 500 });
    }
}
