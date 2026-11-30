const PREFIX = /^\(\d+\+?\)\s/;

/** Tiêu đề kèm số chưa đọc ở đầu; 0 thì bỏ số. Quá 99 ghi "99+" như chấm số ở header. */
export function titleWithCount(title: string, count: number): string {
  const base = title.replace(PREFIX, "");
  if (count <= 0) return base;
  return `(${count > 99 ? "99+" : count}) ${base}`;
}
