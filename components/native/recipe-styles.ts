// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#e9ece6;--surface:#f9faf7;--text:#1e2a24;--accent:#17594a;--accent-deep:#114538;--secondary:#b26206;--line:#c6cfbf;--text-soft:#516157;--radius-card:14px;--radius-ctl:8px;}";
