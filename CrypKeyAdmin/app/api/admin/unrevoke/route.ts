import dbConnect from '@/lib/db';
import { EmailService } from '@/lib/emailService';
import ActiveLicense from '@/models/ActiveLicense';
import LicenseRequest from '@/models/LicenseRequest';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    await dbConnect();

    try {
        const body = await req.json();
        const { requestId } = body;

        if (!requestId) {
            return NextResponse.json(
                { error: 'Missing request ID' },
                { status: 400 }
            );
        }

        // Find the request
        const request = await LicenseRequest.findById(requestId);

        if (!request) {
            return NextResponse.json(
                { error: 'Request not found' },
                { status: 404 }
            );
        }

        if (request.status !== 'approved' || !request.generatedKey) {
            return NextResponse.json(
                { error: 'This request does not have an active license to reactivate' },
                { status: 400 }
            );
        }

        // Reactivate the license directly
        const license = await ActiveLicense.findOneAndUpdate(
            { licenseKey: request.generatedKey },
            {
                status: 'active',
                $unset: { unrevokeReason: "", unrevokeRequestedAt: "" }
            },
            { new: true }
        );

        if (!license) {
            return NextResponse.json(
                { error: 'Active License not found for this request' },
                { status: 404 }
            );
        }

        // Send email notification to user
        EmailService.notifyUserReactivated({
            userName: license.userName || request.fullName,
            userEmail: license.userEmail || request.email
        }).catch(err => console.error('Email notification failed:', err));

        return NextResponse.json({
            success: true,
            licenseKey: request.generatedKey,
            message: 'License reactivated successfully'
        });

    } catch (error: any) {
        console.error('Un-revoke Error:', error);
        return NextResponse.json(
            { error: 'Server Error' },
            { status: 500 }
        );
    }
}
