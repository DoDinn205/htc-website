
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../generated/prisma/client';

const prisma = new PrismaClient();

async function main() {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
        throw new Error(
            'Missing ADMIN_NAME, ADMIN_EMAIL or ADMIN_PASSWORD in .env',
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

    console.log('Admin seed completed successfully.');
}

main()
    .catch((error) => {
        console.error('Admin seed failed:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
