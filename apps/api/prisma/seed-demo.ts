import 'dotenv/config';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { normalizeSectionContent } from '../src/modules/page-sections/section-content';
import type { SectionTemplateSchema } from '../src/modules/page-sections/section-content';
import {
    createRevision,
    lockPage,
} from '../src/modules/pages/page-revision.helper';

// NỘI DUNG MẪU để xem giao diện ngay sau khi cài đặt. Không phải thông tin chính thức của HTC:
// hãy thay bằng nội dung thật trong Admin CMS trước khi công bố.
// Chạy: pnpm --filter @htc/api db:seed:demo   (chạy lại nhiều lần vẫn an toàn)

const prisma = new PrismaClient();

type Locale = 'vi' | 'en';
type Content = Record<string, unknown>;

type DemoSection = {
    type: string;
    vi: Content;
    en: Content;
};

type DemoPage = {
    isHomePage: boolean;
    vi: { slug: string; title: string; metaDescription: string };
    en: { slug: string; title: string; metaDescription: string };
    sections: DemoSection[];
};

const HERO: DemoSection = {
    type: 'hero',
    vi: {
        eyebrow: 'HTC GROUP · NỘI DUNG MẪU',
        heading: 'Kiến tạo công trình bền vững cùng đối tác',
        subheading:
            'Đây là nội dung mẫu để xem giao diện. Hãy thay bằng thông điệp chính thức của công ty trong Admin CMS.',
        backgroundImage: '/placeholders/hero.svg',
        primaryCtaLabel: 'Xem dự án',
        primaryCtaUrl: '/du-an',
        secondaryCtaLabel: 'Liên hệ',
        secondaryCtaUrl: '/lien-he',
    },
    en: {
        eyebrow: 'HTC GROUP · SAMPLE CONTENT',
        heading: 'Building lasting structures with our partners',
        subheading:
            'This is sample content for previewing the design. Replace it with the official company message in the Admin CMS.',
        backgroundImage: '/placeholders/hero.svg',
        primaryCtaLabel: 'View projects',
        primaryCtaUrl: '/projects',
        secondaryCtaLabel: 'Contact us',
        secondaryCtaUrl: '/contact',
    },
};

const ABOUT_INTRO: DemoSection = {
    type: 'about-intro',
    vi: {
        eyebrow: 'VỀ CHÚNG TÔI',
        heading: 'Năng lực thi công và quản lý dự án',
        body: '<p>Đoạn giới thiệu mẫu về doanh nghiệp xây dựng: lĩnh vực hoạt động, quy mô và cam kết chất lượng.</p><p>Nội dung này có thể chỉnh sửa trực tiếp trong trình soạn thảo của Admin CMS.</p>',
        image: '/placeholders/about.svg',
        ctaLabel: 'Tìm hiểu thêm',
        ctaUrl: '/gioi-thieu',
        highlights: [
            { title: 'Chất lượng', description: 'Quy trình kiểm soát chất lượng xuyên suốt dự án.' },
            { title: 'An toàn', description: 'Ưu tiên an toàn lao động tại mọi công trường.' },
            { title: 'Đúng tiến độ', description: 'Kế hoạch rõ ràng, minh bạch với đối tác.' },
        ],
    },
    en: {
        eyebrow: 'ABOUT US',
        heading: 'Construction and project management capability',
        body: '<p>Sample introduction for a construction company: fields of operation, scale and quality commitment.</p><p>This text can be edited directly in the Admin CMS editor.</p>',
        image: '/placeholders/about.svg',
        ctaLabel: 'Learn more',
        ctaUrl: '/about',
        highlights: [
            { title: 'Quality', description: 'Quality control throughout every project.' },
            { title: 'Safety', description: 'Occupational safety first at every site.' },
            { title: 'On schedule', description: 'Clear plans, transparent with partners.' },
        ],
    },
};

const STATS: DemoSection = {
    type: 'stats',
    vi: {
        heading: 'Con số minh họa (thay bằng số liệu thật)',
        items: [
            { value: '100+', label: 'Dự án' },
            { value: '15', label: 'Năm kinh nghiệm' },
            { value: '300+', label: 'Nhân sự' },
            { value: '20', label: 'Đối tác' },
        ],
    },
    en: {
        heading: 'Illustrative figures (replace with real data)',
        items: [
            { value: '100+', label: 'Projects' },
            { value: '15', label: 'Years of experience' },
            { value: '300+', label: 'Team members' },
            { value: '20', label: 'Partners' },
        ],
    },
};

const SERVICES: DemoSection = {
    type: 'service-cards',
    vi: {
        eyebrow: 'LĨNH VỰC HOẠT ĐỘNG',
        heading: 'Dịch vụ của chúng tôi',
        subtitle: 'Danh sách mẫu, sẽ được thay bằng dữ liệu từ module Dịch vụ.',
        items: [
            { title: 'Thi công xây dựng', description: 'Công trình dân dụng và công nghiệp.', url: '/dich-vu' },
            { title: 'Tư vấn thiết kế', description: 'Thiết kế và giám sát kỹ thuật.', url: '/dich-vu' },
            { title: 'Quản lý dự án', description: 'Điều phối tiến độ, chi phí và chất lượng.', url: '/dich-vu' },
        ],
    },
    en: {
        eyebrow: 'WHAT WE DO',
        heading: 'Our services',
        subtitle: 'Sample list, to be replaced by data from the Services module.',
        items: [
            { title: 'Construction', description: 'Residential and industrial works.', url: '/services' },
            { title: 'Design consulting', description: 'Design and technical supervision.', url: '/services' },
            { title: 'Project management', description: 'Schedule, cost and quality coordination.', url: '/services' },
        ],
    },
};

const PROJECT_GRID: DemoSection = {
    type: 'project-grid',
    vi: {
        eyebrow: 'DỰ ÁN',
        heading: 'Dự án tiêu biểu',
        subtitle: 'Khối này sẽ hiển thị dự án thật khi module Dự án hoàn thiện.',
        limit: 6,
        onlyFeatured: true,
        viewAllLabel: 'Xem tất cả dự án',
        viewAllUrl: '/du-an',
    },
    en: {
        eyebrow: 'PROJECTS',
        heading: 'Featured projects',
        subtitle: 'This block shows real projects once the Projects module is done.',
        limit: 6,
        onlyFeatured: true,
        viewAllLabel: 'View all projects',
        viewAllUrl: '/projects',
    },
};

const CTA: DemoSection = {
    type: 'cta',
    vi: {
        heading: 'Bạn có dự án cần trao đổi?',
        body: 'Liên hệ để được tư vấn về nhu cầu và phương án triển khai.',
        buttonLabel: 'Liên hệ ngay',
        buttonUrl: '/lien-he',
        style: 'navy',
    },
    en: {
        heading: 'Have a project to discuss?',
        body: 'Get in touch for advice on your needs and delivery options.',
        buttonLabel: 'Contact us',
        buttonUrl: '/contact',
        style: 'navy',
    },
};

const DEMO_PAGES: DemoPage[] = [
    {
        isHomePage: true,
        vi: {
            slug: 'trang-chu',
            title: 'Trang chủ',
            metaDescription: 'Trang chủ website HTC (nội dung mẫu).',
        },
        en: {
            slug: 'home',
            title: 'Home',
            metaDescription: 'HTC website home page (sample content).',
        },
        sections: [HERO, ABOUT_INTRO, STATS, SERVICES, PROJECT_GRID, CTA],
    },
    {
        isHomePage: false,
        vi: {
            slug: 'gioi-thieu',
            title: 'Giới thiệu',
            metaDescription: 'Giới thiệu về công ty HTC (nội dung mẫu).',
        },
        en: {
            slug: 'about',
            title: 'About us',
            metaDescription: 'About HTC (sample content).',
        },
        sections: [
            {
                ...HERO,
                vi: { ...HERO.vi, heading: 'Về HTC', primaryCtaLabel: undefined, primaryCtaUrl: undefined },
                en: { ...HERO.en, heading: 'About HTC', primaryCtaLabel: undefined, primaryCtaUrl: undefined },
            },
            ABOUT_INTRO,
            STATS,
            CTA,
        ],
    },
];

function stripUndefined(content: Content): Content {
    return Object.fromEntries(
        Object.entries(content).filter(([, value]) => value !== undefined),
    );
}

async function findAdminId(): Promise<string> {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

    const user =
        (email
            ? await prisma.user.findUnique({ where: { email }, select: { id: true } })
            : null) ?? (await prisma.user.findFirst({ select: { id: true } }));

    if (!user) {
        throw new Error('Chưa có tài khoản admin. Hãy chạy db:seed trước.');
    }

    return user.id;
}

async function seedPage(page: DemoPage, userId: string) {
    const existing = await prisma.pageTranslation.findFirst({
        where: { locale: 'vi', slug: page.vi.slug },
        select: { pageId: true },
    });

    if (existing) {
        console.log(`Skip: page "${page.vi.slug}" already exists`);
        return;
    }

    const templates = await prisma.sectionTemplate.findMany({
        where: { name: { in: page.sections.map((section) => section.type) } },
    });

    const templateByName = new Map(
        templates.map((template) => [template.name, template]),
    );

    // Kiểm tra toàn bộ nội dung mẫu bằng đúng bộ validate của API trước khi ghi
    const prepared = page.sections.map((section, index) => {
        const template = templateByName.get(section.type);

        if (!template) {
            throw new Error(`Thiếu section template "${section.type}". Hãy chạy db:seed trước.`);
        }

        const schema = template.schema as unknown as SectionTemplateSchema;

        return {
            templateId: template.id,
            type: section.type,
            sortOrder: (index + 1) * 10,
            translations: (['vi', 'en'] as Locale[]).map((locale) => ({
                locale,
                content: normalizeSectionContent(stripUndefined(section[locale]), schema),
            })),
        };
    });

    await prisma.$transaction(async (tx) => {
        if (page.isHomePage) {
            const demoted = await tx.page.updateMany({
                where: { isHomePage: true, deletedAt: null },
                data: { isHomePage: false },
            });

            if (demoted.count > 0) {
                console.log(`Note: ${demoted.count} existing home page(s) are no longer the home page`);
            }
        }

        const created = await tx.page.create({
            data: {
                isHomePage: page.isHomePage,
                translations: {
                    create: (['vi', 'en'] as Locale[]).map((locale) => ({
                        locale,
                        slug: page[locale].slug,
                        title: page[locale].title,
                        metaTitle: `${page[locale].title} | HTC`,
                        metaDescription: page[locale].metaDescription,
                    })),
                },
                sections: {
                    create: prepared.map((section) => ({
                        templateId: section.templateId,
                        type: section.type,
                        sortOrder: section.sortOrder,
                        translations: {
                            create: section.translations.map((translation) => ({
                                locale: translation.locale,
                                content: translation.content as Prisma.InputJsonValue,
                            })),
                        },
                    })),
                },
            },
            select: { id: true },
        });

        await lockPage(tx, created.id);

        const { version } = await createRevision(tx, created.id, userId, 'Nội dung mẫu');

        await tx.page.update({
            where: { id: created.id },
            data: {
                status: 'PUBLISHED',
                publishedVersion: version,
                publishedAt: new Date(),
                hasDraftChanges: false,
            },
        });

        await tx.auditLog.create({
            data: {
                userId,
                action: 'PUBLISH',
                entityType: 'PAGE',
                entityId: created.id,
                details: { version, source: 'seed-demo' },
            },
        });
    });

    console.log(`Created and published demo page "${page.vi.slug}" / "${page.en.slug}"`);
}

async function main() {
    const userId = await findAdminId();

    for (const page of DEMO_PAGES) {
        await seedPage(page, userId);
    }

    console.log('Demo seed completed.');
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
