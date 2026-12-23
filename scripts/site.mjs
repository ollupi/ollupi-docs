// Local preview and custom-domain builds use the root. CI supplies the Pages
// URL (including its project path) until the custom domain is connected.
export const site = new URL(process.env.OLLUPI_SITE_URL || 'https://ollupi.app/')
if (!site.pathname.endsWith('/')) site.pathname += '/'
