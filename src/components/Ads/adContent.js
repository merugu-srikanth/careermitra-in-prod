// Shared rules for ads placed inside written content (articles, category text, page guides).

// AdSense units "Article Body 01–07" (desktop / mobile) — used in order, one per insertion point (cycling back to 01 after 07).
export const BODY_AD_SLOTS = {
  desktop: ["7874495162", "2742634165", "6881636833", "4455171088", "5069414605", "3756332933", "3944035199"],
  mobile:  ["3892898455", "1653747929", "9340666256", "2528293009", "7377295006", "2591872186", "5373501088"],
};

const AD_FIRST_AFTER_WORDS = 200;  // first ad after ~200 words of text
const AD_GAP_WORDS         = 200;  // then one every ~200 words
const AD_MIN_WORDS_LEFT    = 150;  // no ad if less text than this remains below it

const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

export const countWords = (text) => (String(text).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").match(/\S+/g) || []).length;

/**
 * For content written as a list of sections: pass each section's word count, get back the indexes
 * after which an ad goes. Nothing after the last section (that is usually where the FAQs start).
 */
export function adAfterIndexes(wordCounts) {
  let wordsLeft = wordCounts.reduce((a, b) => a + b, 0);
  let since = 0, need = AD_FIRST_AFTER_WORDS;
  const after = [];
  wordCounts.forEach((words, i) => {
    since += words;
    wordsLeft -= words;
    if (i + 1 < wordCounts.length && since >= need && wordsLeft >= AD_MIN_WORDS_LEFT) {
      after.push(i); since = 0; need = AD_GAP_WORDS;
    }
  });
  return after;
}

/**
 * Splits HTML into segments so an ad can go between them.
 * An ad goes between two top-level blocks (after a paragraph, table or list) once enough words
 * have passed — never right after a heading (it must stay with its text), never inside a table,
 * never in the FAQs, and never near the end. Pure string work, so the server
 * and the browser produce the same result.
 */
export function splitForAds(html, maxAds = Infinity) {
  if (!html || maxAds <= 0) return [html || ""];
  const tagRe = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  const blocks = [];
  let depth = 0, start = 0, name = "", m;
  while ((m = tagRe.exec(html))) {
    if (!m[2]) continue; // comment
    const closing = m[1] === "/", tag = m[2].toLowerCase();
    const selfClosed = VOID_TAGS.has(tag) || m[3].trim().endsWith("/");
    if (closing) {
      depth = Math.max(0, depth - 1);
      if (depth === 0) { blocks.push({ tag: name, html: html.slice(start, tagRe.lastIndex) }); start = tagRe.lastIndex; }
    } else if (selfClosed) {
      if (depth === 0) { blocks.push({ tag, html: html.slice(start, tagRe.lastIndex) }); start = tagRe.lastIndex; }
    } else {
      if (depth === 0) name = tag;
      depth++;
    }
  }
  if (start < html.length) blocks.push({ tag: "", html: html.slice(start) });

  const words = blocks.map((b) => countWords(b.html)); // every block counts — tables too
  // No ads inside the FAQ section: stop at the first "FAQs" / "Frequently Asked Questions" heading.
  let faqAt = blocks.findIndex((b) => HEADING_TAGS.has(b.tag) && /\bfaqs?\b|frequently asked/i.test(b.html.replace(/<[^>]*>/g, " ")));
  if (faqAt < 0) faqAt = blocks.length;
  let wordsLeft = words.slice(0, faqAt).reduce((a, b) => a + b, 0);
  const parts = [];
  let cur = "", since = 0, need = AD_FIRST_AFTER_WORDS;
  blocks.forEach((b, i) => {
    cur += b.html;
    since += words[i];
    if (i < faqAt) wordsLeft -= words[i];
    if (i + 1 < faqAt && !HEADING_TAGS.has(b.tag) && since >= need && wordsLeft >= AD_MIN_WORDS_LEFT && parts.length < maxAds) {
      parts.push(cur); cur = ""; since = 0; need = AD_GAP_WORDS;
    }
  });
  parts.push(cur);
  return parts;
}
