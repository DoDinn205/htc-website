import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MENU_LOCATIONS, MenuLocation, SaveMenuDto } from './dto/save-menu.dto';

const MAX_PER_LOCALE = 12;
const NAMES: Record<MenuLocation, string> = { header: 'Menu chính', footer: 'Menu chân trang' };

export function parseLocation(value: string): MenuLocation {
    if (!(MENU_LOCATIONS as readonly string[]).includes(value)) {
        throw new BadRequestException(`Vị trí menu chỉ được là: ${MENU_LOCATIONS.join(', ')}`);
    }

    return value as MenuLocation;
}

@Injectable()
export class MenusService {
    constructor(private readonly prisma: PrismaService) { }

    async get(location: MenuLocation) {
        const menu = await this.prisma.menu.findUnique({
            where: { location },
            include: { items: { orderBy: { sortOrder: 'asc' } } },
        });

        return {
            location,
            items: (menu?.items ?? []).map((item) => ({
                locale: item.locale, label: item.label, url: item.url ?? '', isVisible: item.isVisible, sortOrder: item.sortOrder,
            })),
        };
    }

    async save(location: MenuLocation, dto: SaveMenuDto, userId: string, ipAddress?: string) {
        for (const locale of ['vi', 'en'] as const) {
            if (dto.items.filter((item) => item.locale === locale).length > MAX_PER_LOCALE) {
                throw new BadRequestException(`Mỗi ngôn ngữ tối đa ${MAX_PER_LOCALE} mục menu`);
            }
        }

        await this.prisma.$transaction(async (tx) => {
            const menu = await tx.menu.upsert({
                where: { location },
                create: { location, name: NAMES[location] },
                update: {},
            });

            await tx.menuItem.deleteMany({ where: { menuId: menu.id } });

            const counters = { vi: 0, en: 0 };

            await tx.menuItem.createMany({
                data: dto.items.map((item) => ({
                    menuId: menu.id,
                    locale: item.locale,
                    label: item.label.trim(),
                    url: item.url.trim(),
                    isVisible: item.isVisible ?? true,
                    sortOrder: ++counters[item.locale] * 10,
                })),
            });

            await tx.auditLog.create({ data: { userId, action: 'UPDATE', entityType: 'MENU', entityId: menu.id, ipAddress } });
        });

        return this.get(location);
    }
}
