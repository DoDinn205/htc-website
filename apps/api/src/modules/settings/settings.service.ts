import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SaveSettingsDto } from './dto/save-settings.dto';

export const SETTING_GROUPS = ['general', 'contact', 'social', 'branding'] as const;
export type SettingGroup = (typeof SETTING_GROUPS)[number];
export type SiteSettings = Record<SettingGroup, Record<string, unknown>>;

// Bỏ giá trị rỗng (chuỗi trống, đối tượng rỗng) để dữ liệu lưu gọn và website dễ kiểm tra "có/không"
export function compact(value: unknown): unknown {
    if (typeof value === 'string') return value.trim() || undefined;

    if (value && typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>)
            .map(([key, item]) => [key, compact(item)] as const)
            .filter(([, item]) => item !== undefined);

        return entries.length ? Object.fromEntries(entries) : undefined;
    }

    return value ?? undefined;
}

@Injectable()
export class SettingsService {
    constructor(private readonly prisma: PrismaService) { }

    async getAll(): Promise<SiteSettings> {
        const rows = await this.prisma.siteSetting.findMany({ where: { key: { in: [...SETTING_GROUPS] } } });
        const result = { general: {}, contact: {}, social: {}, branding: {} } as SiteSettings;

        for (const row of rows) {
            if (row.value && typeof row.value === 'object' && !Array.isArray(row.value)) {
                result[row.key as SettingGroup] = row.value as Record<string, unknown>;
            }
        }

        return result;
    }

    async save(dto: SaveSettingsDto, userId: string, ipAddress?: string) {
        await this.prisma.$transaction(async (tx) => {
            for (const group of SETTING_GROUPS) {
                const incoming = dto[group];

                if (incoming === undefined) continue;

                const value = (compact(JSON.parse(JSON.stringify(incoming))) ?? {}) as object;

                await tx.siteSetting.upsert({
                    where: { key: group },
                    create: { key: group, group, value },
                    update: { value },
                });
            }

            await tx.auditLog.create({ data: { userId, action: 'UPDATE', entityType: 'SITE_SETTING', ipAddress } });
        });

        return this.getAll();
    }
}
