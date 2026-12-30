import { render } from '@react-email/components';
import nodemailer from 'nodemailer';

import { isDev } from '@/lib/utils/core.utils';
import { createError, createSuccess } from '@/lib/utils/createResponse.utils';

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Songsmith';
const EMAIL_SENDER = process.env.SMTP_FROM || process.env.SMTP_USER;

const mailConfig = {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT!),
    secure: !isDev,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
};

export const transporter = nodemailer.createTransport(mailConfig);

export const sendEmail = async (to: string, subject: string, emailComponent: React.ReactElement) => {
    if (!EMAIL_SENDER) return createError('Email sender is not configured.');
    try {
        const html = await render(emailComponent);

        const response = await transporter.sendMail({ from: { name: APP_NAME, address: EMAIL_SENDER }, to, subject, html });
        if (!response) throw new Error('Email sending failed');
        return createSuccess('Email sent successfully.');
    } catch (error) {
        console.error(`Error sending email to ${to}:`, error);
        return createError('Failed to send email.', { error });
    }
};
