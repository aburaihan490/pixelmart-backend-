import Category from './category.model.js';
import { slugify } from './category.validation.js';

interface DefaultCategory {
    name: string;
    description: string;
}

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
    { name: 'Templates', description: 'Website, app and landing page templates' },
    { name: 'UI Kits', description: 'Design systems, components and dashboard kits' },
    { name: 'Source Code', description: 'Ready-to-use starters, scripts and full applications' },
    { name: 'Graphics', description: 'Illustrations, mockups, backgrounds and visual assets' },
    { name: 'E-books', description: 'Guides, handbooks and digital publications' },
    { name: 'Presentation Templates', description: 'Slide decks and pitch presentation themes' },
    { name: 'Icons', description: 'Icon packs and symbol libraries' },
    { name: 'Fonts', description: 'Typefaces and typography bundles' },
];

/**
 * Idempotently ensure the marketplace has default categories so dropdowns
 * (e.g. seller add-product) always have options without overwriting existing data.
 */
export const seedCategories = async (): Promise<void> => {
    const operations = DEFAULT_CATEGORIES.map(({ name, description }) => ({
        updateOne: {
            filter: { slug: slugify(name) },
            update: {
                $setOnInsert: {
                    name,
                    slug: slugify(name),
                    description,
                },
            },
            upsert: true,
        },
    }));

    await Category.bulkWrite(operations, { ordered: false });
};
