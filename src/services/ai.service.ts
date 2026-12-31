import Env from '../config/env.config.js';
import { ApiError } from '../utils/ApiError.js';

interface GenerateDescriptionInput {
    name: string;
    category?: string;
    keywords?: string[];
}

const generateDescription = async (
    input: GenerateDescriptionInput,
): Promise<{ description: string }> => {
    if (!Env.ai_api_key) {
        throw new ApiError(503, 'AI service is not configured');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${Env.ai_api_key}`,
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
                {
                    role: 'system',
                    content: 'Write a concise marketplace product description.',
                },
                {
                    role: 'user',
                    content: `Product: ${input.name}. Category: ${input.category || 'general'}. Keywords: ${(input.keywords || []).join(', ')}`,
                },
            ],
        }),
    });

    if (!response.ok) {
        throw new ApiError(502, 'AI provider request failed');
    }

    const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
    };

    return {
        description: data.choices?.[0]?.message?.content?.trim() || '',
    };
};

export const aiService = { generateDescription };
