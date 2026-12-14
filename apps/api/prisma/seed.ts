
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { Prisma, PrismaClient } from '../generated/prisma/client';

const prisma = new PrismaClient();

type SeedField = {
    key: string;
    label: string;
    type:
    | 'text'
    | 'textarea'
    | 'richtext'
    | 'image'
    | 'url'
    | 'number'
    | 'boolean'
    | 'select'
    | 'list';
    required?: boolean;
    options?: string[];
    itemFields?: SeedField[];
    maxItems?: number;
};

// Cấu trúc trường của từng loại section. Không chứa nội dung chính thức của HTC.
// `name` phải trùng với `type` của PageSection. Mỗi template chỉ tạo mới;
// template đã tồn tại giữ nguyên schema (đổi schema khi đã dùng phải tạo template mới).
const SECTION_TEMPLATES: {
    name: string;
    description: string;
    fields: SeedField[];
}[] = [
        {
            name: 'hero',
            description: 'Banner đầu trang với tiêu đề, mô tả, ảnh nền và nút kêu gọi hành động',
            fields: [
                { key: 'eyebrow', label: 'Dòng nhỏ phía trên', type: 'text' },
                { key: 'heading', label: 'Tiêu đề', type: 'text', required: true },
                { key: 'subheading', label: 'Mô tả ngắn', type: 'textarea' },
                { key: 'backgroundImage', label: 'Ảnh nền', type: 'image' },
                { key: 'primaryCtaLabel', label: 'Nút chính - nhãn', type: 'text' },
                { key: 'primaryCtaUrl', label: 'Nút chính - đường dẫn', type: 'url' },
                { key: 'secondaryCtaLabel', label: 'Nút phụ - nhãn', type: 'text' },
                { key: 'secondaryCtaUrl', label: 'Nút phụ - đường dẫn', type: 'url' },
            ],
        },
        {
            name: 'about-intro',
            description: 'Khối giới thiệu: tiêu đề, nội dung, ảnh và các điểm nổi bật',
            fields: [
                { key: 'eyebrow', label: 'Dòng nhỏ phía trên', type: 'text' },
                { key: 'heading', label: 'Tiêu đề', type: 'text', required: true },
                { key: 'body', label: 'Nội dung', type: 'richtext', required: true },
                { key: 'image', label: 'Ảnh minh họa', type: 'image' },
                { key: 'ctaLabel', label: 'Nút - nhãn', type: 'text' },
                { key: 'ctaUrl', label: 'Nút - đường dẫn', type: 'url' },
                {
                    key: 'highlights',
                    label: 'Điểm nổi bật',
                    type: 'list',
                    maxItems: 6,
                    itemFields: [
                        { key: 'title', label: 'Tiêu đề', type: 'text', required: true },
                        { key: 'description', label: 'Mô tả (HTML)', type: 'richtext' },
                        {
                            key: 'display',
                            label: 'Cách hiển thị',
                            type: 'select',
                            options: ['full', 'compact'],
                        },
                        {
                            key: 'items',
                            label: 'Mục nhỏ bên trong',
                            type: 'list',
                            maxItems: 12,
                            itemFields: [
                                { key: 'title', label: 'Tiêu đề', type: 'text', required: true },
                                { key: 'description', label: 'Mô tả (HTML)', type: 'richtext' },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            name: 'stats',
            description: 'Dãy số liệu năng lực (ví dụ số dự án, số năm kinh nghiệm)',
            fields: [
                { key: 'heading', label: 'Tiêu đề', type: 'text' },
                {
                    key: 'items',
                    label: 'Số liệu',
                    type: 'list',
                    required: true,
                    maxItems: 6,
                    itemFields: [
                        { key: 'value', label: 'Giá trị', type: 'text', required: true },
                        { key: 'label', label: 'Nhãn', type: 'text', required: true },
                    ],
                },
            ],
        },
        {
            name: 'service-cards',
            description: 'Lưới thẻ dịch vụ/lĩnh vực hoạt động nhập thủ công',
            fields: [
                { key: 'eyebrow', label: 'Dòng nhỏ phía trên', type: 'text' },
                { key: 'heading', label: 'Tiêu đề', type: 'text', required: true },
                { key: 'subtitle', label: 'Mô tả', type: 'textarea' },
                {
                    key: 'items',
                    label: 'Thẻ dịch vụ',
                    type: 'list',
                    required: true,
                    maxItems: 12,
                    itemFields: [
                        { key: 'title', label: 'Tên dịch vụ', type: 'text', required: true },
                        { key: 'description', label: 'Mô tả', type: 'textarea' },
                        { key: 'image', label: 'Ảnh', type: 'image' },
                        { key: 'url', label: 'Đường dẫn', type: 'url' },
                    ],
                },
            ],
        },
        {
            name: 'project-grid',
            description: 'Lưới dự án lấy tự động từ module Dự án (hiển thị khi module sẵn sàng)',
            fields: [
                { key: 'eyebrow', label: 'Dòng nhỏ phía trên', type: 'text' },
                { key: 'heading', label: 'Tiêu đề', type: 'text', required: true },
                { key: 'subtitle', label: 'Mô tả', type: 'textarea' },
                { key: 'limit', label: 'Số dự án hiển thị', type: 'number' },
                { key: 'onlyFeatured', label: 'Chỉ dự án nổi bật', type: 'boolean' },
                { key: 'viewAllLabel', label: 'Nút xem tất cả - nhãn', type: 'text' },
                { key: 'viewAllUrl', label: 'Nút xem tất cả - đường dẫn', type: 'url' },
            ],
        },
        {
            name: 'cta',
            description: 'Khối kêu gọi hành động cuối trang',
            fields: [
                { key: 'heading', label: 'Tiêu đề', type: 'text', required: true },
                { key: 'body', label: 'Mô tả', type: 'textarea' },
                { key: 'buttonLabel', label: 'Nút - nhãn', type: 'text', required: true },
                { key: 'buttonUrl', label: 'Nút - đường dẫn', type: 'url', required: true },
                {
                    key: 'style',
                    label: 'Kiểu hiển thị',
                    type: 'select',
                    options: ['navy', 'bronze', 'light'],
                },
            ],
        },
    ];

async function seedSectionTemplates() {
    for (const template of SECTION_TEMPLATES) {
        await prisma.sectionTemplate.upsert({
            where: { name: template.name },
            // about-intro được mở rộng cấu trúc nên cập nhật cả schema; các mẫu khác giữ nguyên tùy chỉnh
            update: template.name === 'about-intro'
                ? {
                    description: template.description,
                    schema: { version: 1, fields: template.fields } as unknown as Prisma.InputJsonValue,
                }
                : { description: template.description },
            create: {
                name: template.name,
                description: template.description,
                schema: {
                    version: 1,
                    fields: template.fields,
                } as unknown as Prisma.InputJsonValue,
            },
        });
    }

    console.log(`Section templates ready: ${SECTION_TEMPLATES.length}`);
}

async function main() {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
        throw new Error(
            'Missing ADMIN_NAME, ADMIN_EMAIL or ADMIN_PASSWORD in .env',
        );
    }

    // Cùng quy tắc với màn đăng nhập (IsEmail): cần có tên miền, ví dụ admin@congty.vn
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        throw new Error(
            `ADMIN_EMAIL "${email}" is not a valid email address (expected something like admin@example.com)`,
        );
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('Admin password must not exceed 72 bytes');
    }

    if (password.length < 12) {
        throw new Error('Admin password must contain at least 12 characters');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const role = await prisma.role.upsert({
        where: { name: 'SUPER_ADMIN' },
        update: {
            description: 'Quản trị viên cấp cao của website HTC',
        },
        create: {
            name: 'SUPER_ADMIN',
            description: 'Quản trị viên cấp cao của website HTC',
        },
    });

    const existingUser = await prisma.user.findUnique({
        where: { email },
    });

    if (existingUser) {
        await prisma.user.update({
            where: { email },
            data: {
                fullName: name,
                roleId: role.id,
                status: 'ACTIVE',
            },
        });

        console.log(`Admin account already exists: ${email}`);
        console.log('Existing password was preserved.');
    } else {
        await prisma.user.create({
            data: {
                fullName: name,
                email,
                passwordHash,
                roleId: role.id,
                status: 'ACTIVE',
            },
        });

        console.log(`Created initial Admin account: ${email}`);
    }

    await seedSectionTemplates();

    console.log('Seed completed successfully.');
}

main()
    .catch((error) => {
        console.error('Admin seed failed:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
