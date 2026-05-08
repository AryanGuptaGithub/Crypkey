import nodemailer from 'nodemailer';

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_EMAIL,
        pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ''), // Remove spaces from app password
    },
});

// Email templates
const templates = {
    // Admin notification: New license request
    adminNewRequest: (data: { fullName: string; email: string; phone: string; deviceName: string }) => ({
        subject: '🔔 New License Request - CrypKey',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
                <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h2 style="color: #2563eb; margin-bottom: 20px;">📱 New License Request Received</h2>
                    <p style="color: #666; margin-bottom: 20px;">A new user has requested a license for CrypKey Password Manager.</p>
                    
                    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <h3 style="color: #334155; margin-top: 0;">User Details:</h3>
                        <p style="margin: 8px 0;"><strong>Name:</strong> ${data.fullName}</p>
                        <p style="margin: 8px 0;"><strong>Email:</strong> ${data.email}</p>
                        <p style="margin: 8px 0;"><strong>Phone:</strong> ${data.phone}</p>
                        <p style="margin: 8px 0;"><strong>Device:</strong> ${data.deviceName}</p>
                    </div>
                    
                    <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
                       style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600;">
                        Review in Dashboard →
                    </a>
                </div>
            </div>
        `,
    }),

    // Admin notification: Unrevoke request
    adminUnrevokeRequest: (data: { userName: string; userEmail: string; deviceName: string; reason: string }) => ({
        subject: '🔄 Unrevoke Request - CrypKey',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
                <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h2 style="color: #ea580c; margin-bottom: 20px;">🔄 License Reactivation Request</h2>
                    <p style="color: #666; margin-bottom: 20px;">A user has requested to reactivate their revoked license.</p>
                    
                    <div style="background-color: #fff7ed; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #ea580c;">
                        <h3 style="color: #334155; margin-top: 0;">User Details:</h3>
                        <p style="margin: 8px 0;"><strong>Name:</strong> ${data.userName}</p>
                        <p style="margin: 8px 0;"><strong>Email:</strong> ${data.userEmail}</p>
                        <p style="margin: 8px 0;"><strong>Device:</strong> ${data.deviceName}</p>
                        <p style="margin: 8px 0;"><strong>Reason:</strong> ${data.reason}</p>
                    </div>
                    
                    <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" 
                       style="display: inline-block; background-color: #ea580c; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600;">
                        Review Request →
                    </a>
                </div>
            </div>
        `,
    }),

    // User notification: License key delivery
    userLicenseKey: (data: { fullName: string; licenseKey: string }) => ({
        subject: '🎉 Your CrypKey License is Ready!',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
                <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h2 style="color: #16a34a; margin-bottom: 20px;">🎉 Welcome to CrypKey!</h2>
                    <p style="color: #666; margin-bottom: 20px;">Hi ${data.fullName},</p>
                    <p style="color: #666; margin-bottom: 20px;">Great news! Your license request has been approved. Here's your license key:</p>
                    
                    <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin-bottom: 20px; text-align: center; border: 2px dashed #16a34a;">
                        <p style="margin: 0 0 10px 0; color: #666; font-size: 14px;">Your License Key</p>
                        <p style="margin: 0; font-size: 24px; font-weight: bold; color: #16a34a; letter-spacing: 2px; font-family: monospace;">
                            ${data.licenseKey}
                        </p>
                    </div>
                    
                    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <h3 style="color: #334155; margin-top: 0;">📱 Next Steps:</h3>
                        <ol style="color: #666; line-height: 1.8;">
                            <li>Open the CrypKey app on your device</li>
                            <li>Navigate to the License Activation screen</li>
                            <li>Enter the license key above</li>
                            <li>Start securing your passwords!</li>
                        </ol>
                    </div>
                    
                    <p style="color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                        This license is bound to your device and cannot be transferred. Keep this email safe for your records.
                    </p>
                </div>
            </div>
        `,
    }),

    // User notification: Account reactivated
    userReactivated: (data: { userName: string; userEmail: string }) => ({
        subject: '✅ Your CrypKey Account Has Been Reactivated',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
                <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h2 style="color: #16a34a; margin-bottom: 20px;">✅ Account Reactivated Successfully</h2>
                    <p style="color: #666; margin-bottom: 20px;">Hi ${data.userName},</p>
                    <p style="color: #666; margin-bottom: 20px;">Good news! Your CrypKey license has been reactivated by our admin team.</p>
                    
                    <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #16a34a;">
                        <p style="margin: 0; color: #16a34a; font-weight: 600;">🎉 You now have full access to your account!</p>
                    </div>
                    
                    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <h3 style="color: #334155; margin-top: 0;">What's Next?</h3>
                        <p style="color: #666; margin: 0;">Simply open the CrypKey app on your device. Your license will be automatically validated and you'll regain access to all your stored passwords.</p>
                    </div>
                    
                    <p style="color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                        If you have any questions or concerns, please don't hesitate to reach out to our support team.
                    </p>
                </div>
            </div>
        `,
    }),
};

// Email service functions
export const EmailService = {
    // Send email to admin about new license request
    async notifyAdminNewRequest(data: { fullName: string; email: string; phone: string; deviceName: string }) {
        try {
            const template = templates.adminNewRequest(data);
            await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: process.env.GMAIL_EMAIL, // Admin email
                subject: template.subject,
                html: template.html,
            });
            console.log('✅ Admin notified about new license request');
        } catch (error) {
            console.error('❌ Failed to send admin notification:', error);
            // Don't throw - email failure shouldn't break the request flow
        }
    },

    // Send email to admin about unrevoke request
    async notifyAdminUnrevokeRequest(data: { userName: string; userEmail: string; deviceName: string; reason: string }) {
        try {
            const template = templates.adminUnrevokeRequest(data);
            await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: process.env.GMAIL_EMAIL, // Admin email
                subject: template.subject,
                html: template.html,
            });
            console.log('✅ Admin notified about unrevoke request');
        } catch (error) {
            console.error('❌ Failed to send admin unrevoke notification:', error);
        }
    },

    // Send license key to user
    async sendLicenseKeyToUser(data: { fullName: string; email: string; licenseKey: string }) {
        try {
            const template = templates.userLicenseKey(data);
            await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: data.email,
                subject: template.subject,
                html: template.html,
            });
            console.log(`✅ License key sent to ${data.email}`);
            return { success: true };
        } catch (error) {
            console.error('❌ Failed to send license key email:', error);
            throw new Error('Failed to send email');
        }
    },

    // Send reactivation confirmation to user
    async notifyUserReactivated(data: { userName: string; userEmail: string }) {
        try {
            const template = templates.userReactivated(data);
            await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: data.userEmail,
                subject: template.subject,
                html: template.html,
            });
            console.log(`✅ Reactivation email sent to ${data.userEmail}`);
        } catch (error) {
            console.error('❌ Failed to send reactivation email:', error);
            // Don't throw - email failure shouldn't break the unrevoke flow
        }
    },
};
