import dbConnect from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
    try {
        console.log('[TEST-DB] Starting database connection test...');
        const startTime = Date.now();

        await dbConnect();

        const duration = Date.now() - startTime;
        console.log(`[TEST-DB] Database connected successfully in ${duration}ms`);

        return NextResponse.json({
            success: true,
            message: 'Database connection successful',
            connectionTime: `${duration}ms`
        });
    } catch (error: any) {
        console.error('[TEST-DB] Database connection failed:', error);
        return NextResponse.json({
            success: false,
            error: error.message || 'Database connection failed',
            details: error.toString()
        }, { status: 500 });
    }
}
