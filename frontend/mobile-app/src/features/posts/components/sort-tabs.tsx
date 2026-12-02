import { POST_SORT_LABELS, POST_SORT_VALUES, type PostSort } from "@xom-nho/api";
import { SegmentedTabs } from "@/components/segmented-tabs";

/** Các ô bằng nhau (pages/mobile.md, "Điều hướng"), đủ cho nhãn dài nhất "Nhiều người đọc". */
const CELL_WIDTH = 140;
const OPTIONS = POST_SORT_VALUES.map((sort) => ({ value: sort, label: POST_SORT_LABELS[sort] }));

/**
 * Tab "Mới" / "Nhiều người đọc" của Trang chủ (chốt 2026-12-01): viên `glass-primary` trượt như thanh tab dưới.
 */
export function SortTabs({
  value,
  onChange,
}: {
  value: PostSort;
  onChange: (sort: PostSort) => void;
}) {
  return (
    <SegmentedTabs
      options={OPTIONS}
      value={value}
      onChange={onChange}
      cellWidth={CELL_WIDTH}
      accessibilityLabel="Sắp xếp bài viết"
    />
  );
}
