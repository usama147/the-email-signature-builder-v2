// Vercel Function: renders a built-in social or contact icon as a PNG.
// Gmail and Outlook don't display inline SVG, so exported signatures point their icons here instead, e.g.
//   /api/icon?set=social&name=linkedin&color=555555&w=24&h=24
// During `npm run dev`, vite.config.ts serves this same handler.
import { Resvg } from '@resvg/resvg-js';
import { socialIconToHtml, contactIconToHtml } from '../utils/socialIconToHtml.js';
import type { SocialNetwork, ContactIconType } from '../types';

const SOCIAL_NETWORKS: SocialNetwork[] = ['linkedin', 'twitter', 'github', 'facebook', 'instagram', 'website'];
const CONTACT_ICONS: ContactIconType[] = ['phone', 'mobile', 'email', 'website', 'location', 'calendar', 'user'];

// Icons are rendered at 2x their display size so they stay sharp on high-DPI screens.
const SCALE = 2;
const MAX_SIZE = 128;

const parseSize = (value: string | null): number => {
    const size = parseInt(value || '', 10);
    return Number.isFinite(size) ? Math.min(Math.max(size, 1), MAX_SIZE) : 24;
};

export function GET(request: Request): Response {
    const params = new URL(request.url).searchParams;
    const set = params.get('set');
    const name = params.get('name') || '';
    const color = params.get('color') || '000000';

    if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(color)) {
        return new Response('Invalid color', { status: 400 });
    }

    const width = parseSize(params.get('w')) * SCALE;
    const height = parseSize(params.get('h')) * SCALE;

    let svg: string;
    if (set === 'social' && SOCIAL_NETWORKS.includes(name as SocialNetwork)) {
        svg = socialIconToHtml(name as SocialNetwork, width, height, `#${color}`);
    } else if (set === 'contact' && CONTACT_ICONS.includes(name as ContactIconType)) {
        svg = contactIconToHtml(name as ContactIconType, width, height, `#${color}`);
    } else {
        return new Response('Unknown icon', { status: 404 });
    }

    const png = new Resvg(svg.trim()).render().asPng();
    return new Response(new Uint8Array(png), {
        headers: {
            'Content-Type': 'image/png',
            // The URL fully describes the image, so it can be cached for good by browsers, email proxies and Vercel's CDN.
            'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
        },
    });
}
