import { NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';

export type SupportedLocale = 'vi' | 'en';

/**
 * Immutable copy of a page's content, stored in PageRevision.snapshot.
 * Only content is versioned. Per-language `slug` and `isHomePage` are recorded for
 * reference but are NOT restored over live values (URLs take effect immediately).
 * Revisions created before slugs became per-language have no `slug` fields.
 */
export type PageSnapshot = {
    slug?: string;
    isHomePage: boolean;
    translations: {
        locale: SupportedLocale;
        slug?: string;
        title: string;
        metaTitle: string | null;
        metaDescription: string | null;
    }[];
    sections: {
        id: string;
        templateId: string | null;
        type: string;
        sortOrder: number;
        isVisible: boolean;
        settings: unknown;
        translations: {
            locale: SupportedLocale;
            content: Record<string, unknown>;
        }[];
    }[];
};

/**
 * One lock per page, shared by every service that changes a page, its sections
 * or its revisions. Serializes version numbering and publish/restore.
 */
export async function lockPage(
    tx: Prisma.TransactionClient,
    pageId: string,
): Promise<void> {
    const lockKey = `htc:page:${pageId}`;

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
}

/** Marks that the working copy now differs from the published snapshot. */
export async function markDraftChanged(
    tx: Prisma.TransactionClient,
    pageId: string,
): Promise<void> {
    await tx.page.update({
        where: { id: pageId },
        data: { hasDraftChanges: true },
    });
}

export async function buildPageSnapshot(
    tx: Prisma.TransactionClient,
    pageId: string,
): Promise<PageSnapshot> {
    const page = await tx.page.findFirst({
        where: { id: pageId, deletedAt: null },
        include: {
            translations: true,
            sections: {
                orderBy: { sortOrder: 'asc' },
                include: { translations: true },
            },
        },
    });

    if (!page) {
        throw new NotFoundException('Không tìm thấy trang');
    }

    return {
        isHomePage: page.isHomePage,
        translations: page.translations.map((item) => ({
            locale: item.locale,
            slug: item.slug,
            title: item.title,
            metaTitle: item.metaTitle,
            metaDescription: item.metaDescription,
        })),
        sections: page.sections.map((section) => ({
            id: section.id,
            templateId: section.templateId,
            type: section.type,
            sortOrder: section.sortOrder,
            isVisible: section.isVisible,
            settings: section.settings,
            translations: section.translations.map((item) => ({
                locale: item.locale,
                content: item.content as Record<string, unknown>,
            })),
        })),
    };
}

/**
 * Stores the current working copy as the next revision.
 * Call only while holding the page lock (inside the same transaction).
 */
export async function createRevision(
    tx: Prisma.TransactionClient,
    pageId: string,
    userId: string,
    note: string,
): Promise<{ version: number; snapshot: PageSnapshot }> {
    const snapshot = await buildPageSnapshot(tx, pageId);

    const latest = await tx.pageRevision.findFirst({
        where: { pageId },
        orderBy: { version: 'desc' },
        select: { version: true },
    });

    const version = (latest?.version ?? 0) + 1;

    await tx.pageRevision.create({
        data: {
            pageId,
            version,
            note,
            createdById: userId,
            snapshot: snapshot as unknown as Prisma.InputJsonValue,
        },
    });

    return { version, snapshot };
}
