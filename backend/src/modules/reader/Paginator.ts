export class Paginator {
  constructor(private readonly charsPerPage = 3_000) {}

  paginate(text: string): string[] {
    const paragraphs = text
      .split(/\r?\n\s*\r?\n/)
      .map((paragraph) => paragraph.replace(/\s*\r?\n\s*/g, ' ').trim())
      .filter(Boolean);
    const pages: string[] = [];
    let current: string[] = [];
    let length = 0;
    for (const paragraph of paragraphs) {
      if (length > 0 && length + paragraph.length > this.charsPerPage) {
        pages.push(current.join('\n\n'));
        current = [];
        length = 0;
      }
      current.push(paragraph);
      length += paragraph.length;
    }
    if (current.length > 0) pages.push(current.join('\n\n'));
    return pages;
  }
}
