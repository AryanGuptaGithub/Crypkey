import dbConnect from '@/lib/db';
import AdminSetting from '@/models/AdminSetting';
import { NextResponse } from 'next/server';

export async function GET() {
    await dbConnect();
    try {
        const settings = await (AdminSetting as any).getSettings();
        return NextResponse.json(settings);
    } catch (error) {
        return NextResponse.json({ error: 'Server Error' }, { status: 500 });
    }
}

export async function POST(req: Request) {
    await dbConnect();
    try {
        const { autoApprove } = await req.json();

        const settings = await AdminSetting.findOneAndUpdate(
            { key: 'system_settings' },
            { autoApprove, updatedAt: new Date() },
            { new: true, upsert: true }
        );

        return NextResponse.json(settings);
    } catch (error) {
        return NextResponse.json({ error: 'Server Error' }, { status: 500 });
    }
}
