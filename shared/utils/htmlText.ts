const entities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': '\'', '&nbsp;': ' ' };

/** Plain text of an HTML snippet: block tags become spaces, inline tags vanish, basic entities are decoded, whitespace is collapsed. */
export function htmlToText(html: string | undefined): string {
  return (html ?? '')
    .replace(/<\/?(?:p|br|li|ul|ol|div|h[1-6]|blockquote|hr|tr|td)\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, entity => entities[entity]!)
    .replace(/\s+/g, ' ')
    .trim();
}
