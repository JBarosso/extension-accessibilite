
// Helper to generate a unique selector or use index
function getUniqueSelector(el) {
    if (el.id) return `#${el.id}`;
    // Fallback to minimal info if no ID
    let path = [];
    while (el.nodeType === Node.ELEMENT_NODE) {
        let selector = el.nodeName.toLowerCase();
        if (el.className && typeof el.className === 'string') {
            // clean class names
            const classes = el.className.trim().split(/\s+/).filter(c => c.length > 0 && !c.includes(':'));
            if (classes.length > 0 && classes.length < 3) { // Use class if simple
                selector += "." + classes.join(".");
            }
        }
        let sib = el, nth = 1;
        while (sib = sib.previousElementSibling) {
            if (sib.nodeName.toLowerCase() === selector.split('.')[0]) nth++; // compare tag only
        }
        // simple nth-of-type
        if (nth > 1) selector += `:nth-of-type(${nth})`;
        path.unshift(selector);
        el = el.parentNode;
    }
    return path.join(" > ");
}

// Store references to highlighted elements to clear them
let highlightedElement = null;
let originalOutline = "";
let originalOutlineOffset = "";
let originalBoxShadow = "";

function highlightElement(xpathOrSelector) {
    // Clear previous
    if (highlightedElement) {
        highlightedElement.style.outline = originalOutline;
        highlightedElement.style.outlineOffset = originalOutlineOffset;
        highlightedElement.style.boxShadow = originalBoxShadow;
        highlightedElement = null;
    }

    // Find element. Currently simple implementation assuming selector or we store reference in memory?
    // Sending efficient references back and forth is tricky. 
    // Let's use a simpler approach: the audit returns a list with an internal ID or unique path.
    // For this MVP, let's regenerate the selector mechanism or just use the index in the NodeList of tag types.

    // Re-finding based on selector:
    try {
        const el = document.querySelector(xpathOrSelector);
        if (el) {
            // Store original styles
            originalOutline = el.style.outline;
            originalOutlineOffset = el.style.outlineOffset;
            originalBoxShadow = el.style.boxShadow;

            // Apply highlight
            el.style.outline = "4px solid #ef4444"; // Tailwind red-500
            el.style.outlineOffset = "2px";
            el.style.boxShadow = "0 0 0 6px rgba(239, 68, 68, 0.4)";
            el.style.transition = "all 0.3s ease-in-out";


            // Scroll with margin
            el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });

            // Log for inspection
            console.groupCollapsed(`%cA11y Highlight: ${xpathOrSelector}`, "color: #ef4444; font-weight: bold;");
            console.info("%cClick below to inspect element:", "color: #666;");
            console.info(el);
            console.groupEnd();

            highlightedElement = el;
        } else {
            console.warn("Element not found for selector:", xpathOrSelector);
        }
    } catch (e) {
        console.error("Highlight error:", e);
    }
}

function auditPage() {
    const issues = [];

    // 1. Audit Images
    const images = document.querySelectorAll('img');
    images.forEach((img, index) => {
        if (!img.hasAttribute('alt') || img.alt.trim() === "") {
            // Check if decorative? (aria-hidden=true)
            if (img.getAttribute('aria-hidden') !== 'true') {
                issues.push({
                    id: `img-${index}`,
                    type: 'error',
                    category: 'Image',
                    message: 'Image sans attribut alt (alternative text)',
                    selector: getUniqueSelector(img),
                    learnMore: 'https://developer.mozilla.org/fr/docs/Web/HTML/Element/img#attributs'
                });
            }
        }
    });

    // 2. Audit Headings
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let lastLevel = 0;
    headings.forEach((h, index) => {
        const currentLevel = parseInt(h.tagName.substring(1));
        if (currentLevel > lastLevel + 1) {
            issues.push({
                id: `heading-${index}`,
                type: 'error',
                category: 'Structure',
                message: `Saut de niveau de titre incorrect (H${lastLevel} -> H${currentLevel})`,
                selector: getUniqueSelector(h),
                learnMore: 'https://www.w3.org/WAI/tutorials/page-structure/headings/'
            });
        }
        lastLevel = currentLevel;
    });

    // 3. Contrast (Simplified)
    // Checking widely is expensive. Let's check a few text elements or small sample?
    // User asked for "scan", implying somewhat comprehensive.
    // Let's scan headers and paragraphs.
    const textElements = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, span, button, a');
    // Limit to first 100 to avoid perf kill in this MVP
    let checkedCount = 0;

    // Helper for luminance
    function getLuminance(r, g, b) {
        let a = [r, g, b].map(function (v) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    }

    function getContrastRatio(fg, bg) {
        // Parse rgb/rgba
        // simplistic parser
        const parseRgb = (color) => {
            const match = color.match(/\d+/g);
            if (!match || match.length < 3) return null;
            return match.map(Number);
        }

        const fgc = parseRgb(fg);
        const bgc = parseRgb(bg);

        if (!fgc || !bgc) return null; // can't determine (transparent etc)

        // Assume opacity 1 for simplicity if not handled
        const L1 = getLuminance(fgc[0], fgc[1], fgc[2]);
        const L2 = getLuminance(bgc[0], bgc[1], bgc[2]);

        const lighter = Math.max(L1, L2);
        const darker = Math.min(L1, L2);

        return (lighter + 0.05) / (darker + 0.05);
    }

    for (let el of textElements) {
        if (checkedCount > 200) break;

        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;

        const fg = style.color;
        const bg = style.backgroundColor;

        // If bg is transparent (often is), we need to look up. 
        // Too complex for MVP to traverse up DOM for effective background.
        // We skip if transparent/rgba(0,0,0,0)
        if (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue;

        const ratio = getContrastRatio(fg, bg);
        if (ratio && ratio < 4.5) { // AA standard for normal text
            // Large text can be 3.0. Simplification: 4.5
            issues.push({
                id: `contrast-${checkedCount}`,
                type: 'error',
                category: 'Contrast',
                message: `Contraste insuffisant (${ratio.toFixed(2)})`,
                selector: getUniqueSelector(el),
                learnMore: 'https://developer.mozilla.org/fr/docs/Web/Accessibility/Understanding_WCAG/Perceivable#distinguishable'
            });
        }
        checkedCount++;
    }
    return issues;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "PING") {
        sendResponse({ status: "ok" });
    } else if (request.action === "ANALYZE") {
        // Wrap in try/catch to ensure response
        try {
            const results = auditPage();
            sendResponse({ results });
        } catch (e) {
            console.error("Audit failed:", e);
            sendResponse({ results: [], error: e.message });
        }
    } else if (request.action === "HIGHLIGHT") {
        highlightElement(request.selector);
        sendResponse({ status: "highlighted" });
    } else if (request.action === "RELOAD") {
        window.location.reload();
        sendResponse({ status: "reloading" });
    }
    return true; // Keep true as we might want async later, but now we satisfy it.
});
