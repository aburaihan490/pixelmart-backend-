export const ALLOWED_FILE_TYPES = [
    'fig',
    'sketch',
    'xd',
    'psd',
    'zip',
    'pdf',
    'epub',
    'pptx',
    'docx',
    'html',
    'js',
    'tsx',
    'svg',
    'png',
    'mp4',
] as const;

export type AllowedFileType = (typeof ALLOWED_FILE_TYPES)[number];

/** Maximum size (100 MB) for a private digital product file. */
export const MAX_PRODUCT_FILE_SIZE = 100 * 1024 * 1024;
