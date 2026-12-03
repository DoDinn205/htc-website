import { ServiceUnavailableException } from '@nestjs/common';
import { createHash } from 'crypto';

export const ALLOWED_FORMATS = 'jpg,jpeg,png,webp,gif,avif,svg';
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type CloudinaryConfig = {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
    folder: string;
};

// Trả về null khi chưa cấu hình, để giao diện báo rõ thay vì lỗi khó hiểu.
export function readCloudinaryConfig(): CloudinaryConfig | null {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) return null;

    const folder = (process.env.CLOUDINARY_FOLDER?.trim() || 'htc').replace(/^\/+|\/+$/g, '');

    return { cloudName, apiKey, apiSecret, folder };
}

export function requireCloudinaryConfig(): CloudinaryConfig {
    const config = readCloudinaryConfig();

    if (!config) {
        throw new ServiceUnavailableException(
            'Chưa cấu hình Cloudinary. Hãy đặt CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET trong .env của API',
        );
    }

    return config;
}

// Chữ ký Cloudinary: sắp xếp tham số theo tên, nối "k=v&...", cộng API secret rồi SHA-1.
export function signParams(params: Record<string, string | number>, apiSecret: string) {
    const payload = Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join('&');

    return createHash('sha1').update(payload + apiSecret).digest('hex');
}
