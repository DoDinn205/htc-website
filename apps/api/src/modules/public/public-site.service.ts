import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

type Locale = 'vi' | 'en';

@Injectable()
export class PublicSiteService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly settings: SettingsService,
    ) { }

    // Thông tin chung của website: cài đặt và menu (header, footer) theo ngôn ngữ.
    // Menu trống thì website tự dùng menu mặc định có sẵn trong mã nguồn.
    async getSite(locale: Locale = 'vi') {
        const [settings, items] = await Promise.all([
            this.settings.getAll(),
            this.prisma.menuItem.findMany({
                where: { locale, isVisible: true, menu: { location: { in: ['header', 'footer'] } } },
                orderBy: { sortOrder: 'asc' },
                select: { label: true, url: true, menu: { select: { location: true } } },
            }),
        ]);

        const menu = (location: string) =>
            items.filter((item) => item.menu.location === location && item.url).map((item) => ({ label: item.label, url: item.url as string }));

        return { locale, settings, menus: { header: menu('header'), footer: menu('footer') } };
    }
}
