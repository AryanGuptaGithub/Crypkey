import dbConnect from '@/lib/db';
import { EmailService } from '@/lib/emailService';
import LicenseRequest from '@/models/LicenseRequest';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    await dbConnect();

    try {
        const { id } = await req.json();

        if (!id) {
            return NextResponse.json(
                { error: 'Missing request ID' },
                { status: 400 }
            );
        }

        // Find the request
        const request = await LicenseRequest.findById(id);

        if (!request) {
            return NextResponse.json(
                { error: 'Request not found' },
                { status: 404 }
            );
        }

        // Check if approved and has license key
        if (request.status !== 'approved' || !request.generatedKey) {
            return NextResponse.json(
                { error: 'Request must be approved with a generated key' },
                { status: 400 }
            );
        }

        // Send email to user
        await EmailService.sendLicenseKeyToUser({
            fullName: request.fullName,
            email: request.email,
            licenseKey: request.generatedKey
        });

        // Update request to mark email as sent
        request.emailSent = true;
        request.emailSentAt = new Date();
        await request.save();

        return NextResponse.json({
            success: true,
            message: 'License key sent successfully'
        });

    } catch (error: any) {
        console.error('Send Key Error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to send email' },
            { status: 500 }
        );
    }
}
