// Adapt the generated Pages copies without changing TypeDoc or Istanbul's source output.
const reportStyles = `
  :focus-visible { outline: 3px solid #1769b1; outline-offset: 2px; }
  .skip-report { position: absolute; top: -5rem; left: 1rem; z-index: 100; }
  .skip-report:focus { top: 0.5rem; padding: 0.5rem; background: white; color: #174ea6; }
  @media (forced-colors: active) { :focus-visible { outline-color: Highlight; } }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto !important; }
    *, *::before, *::after { transition-duration: 0.01ms !important; }
  }
`;

export function improveApi(html) {
  const page = html
    .replace(
      '<header class="tsd-page-toolbar">',
      '<header class="tsd-page-toolbar"><a class="skip-report" href="#api-main">Skip to API content</a>',
    )
    .replace(
      '<div class="col-content">',
      '<div class="col-content" role="main" id="api-main" tabindex="-1">',
    )
    .replace(
      '<div class="col-sidebar">',
      '<div class="col-sidebar" role="complementary" aria-label="API navigation">',
    )
    .replace('id="tsd-search-input"', 'id="tsd-search-input" aria-label="Search the docs"')
    .replace('id="tsd-search-results"', 'id="tsd-search-results" aria-label="API search results"')
    .replace(
      /<h1 id="ui-headless-runtime"([^>]*?)>(.*?)<\/h1>/su,
      '<h2 id="ui-headless-runtime"$1>$2</h2>',
    )
    .replace(
      /<h5 class="tsd-index-heading uppercase">(.*?)<\/h5>/gu,
      '<h2 class="tsd-index-heading uppercase">$1</h2>',
    )
    .replace(/<h3>(Settings|On This Page)<\/h3>/gu, '<h2>$1</h2>');
  // TypeDoc uses h4 for signature headings even when the signature belongs directly to the page.
  const firstSection = page.search(/<h[23]\b/u);
  const intro = firstSection < 0 ? page : page.slice(0, firstSection);
  const headings = intro.replace(/<(\/?)(?:h4|h5)\b/gu, '<$1h2');
  return (headings + page.slice(intro.length)).replace(
    '</head>',
    `<style>${reportStyles}
    .tsd-accordion-summary h2, .tsd-parameters-title, .tsd-returns-title { font-size: 1.05rem; }
    .col-content { min-width: 0; overflow-wrap: anywhere; }
    .col-content :focus-visible { scroll-margin-block-start: 4rem; }
    .tsd-typography p a, .tsd-typography li a, .tsd-generator a { text-decoration: underline; }
    .tsd-navigation a { min-height: 24px; }
    .tsd-page-toolbar :focus-visible, .col-sidebar :focus-visible { outline-color: var(--color-focus-outline); }
  </style></head>`,
  );
}

export function improveCoverage(html) {
  const page = html
    .replace("<div class='wrapper'>", '<div class="wrapper" role="main">')
    .replace(
      '<div class="quiet">\n                Filter:',
      '<div class="quiet"><label for="fileSearch">Filter:</label>',
    )
    .replace(
      '<div class="pad1">\n<table class="coverage-summary">',
      '<div class="pad1" role="region" aria-label="Coverage summary" tabindex="0">\n<table class="coverage-summary">',
    )
    .replace(
      '<pre><table class="coverage">',
      '<pre role="region" aria-label="Source coverage" tabindex="0"><table class="coverage">',
    )
    .replace(
      "<div class='footer quiet pad2 space-top1 center small'>",
      '<div class="footer quiet pad2 space-top1 center small" role="contentinfo">',
    )
    .replace(/<th data-col="(\w+)"([^>]*)>([^<]*)<\/th>/gu, (_, column, attributes, text) => {
      const label =
        text || (column === 'pic' ? 'Coverage chart' : column.replace('_raw', ' count'));
      return `<th scope="col" data-col="${column}"${attributes}><button type="button">${label}</button></th>`;
    });
  return page.replace(
    '</head>',
    `<style>${reportStyles}
    html, body, .wrapper { max-width: 100%; }
    .pad1, pre { max-width: 100%; overflow-x: auto; }
    .coverage-summary { min-width: 56rem; }
    .quiet, .com, .ignore-none { color: #505050 !important; }
    .quiet a, a { color: #004e96; opacity: 1; text-decoration: underline; }
    .coverage-summary td.empty { color: #444; opacity: 1; }
    .fun { color: #a00000; }
    .str, .atv { color: #005b00; }
    .highlighted, .highlighted * { color: white !important; }
    .coverage-summary button { min-height: 24px; font: inherit; color: inherit; cursor: pointer; }
    #fileSearch { min-height: 24px; max-width: 100%; border: 1px solid #707070; }
    .wrapper { height: auto; margin: 0; }
    .footer { height: auto; }
    .push { display: none; }
  </style></head>`,
  );
}
