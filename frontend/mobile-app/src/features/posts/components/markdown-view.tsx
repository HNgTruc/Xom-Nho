import * as WebBrowser from "expo-web-browser";
import { Fragment, type ReactNode, useMemo } from "react";
import { Linking, Platform, StyleSheet, Text, View } from "react-native";
import { font, radius, reading, space, text } from "@/theme";
import { useTheme } from "@/theme/use-theme";
import { type MdBlock, type MdInline, parseMarkdown } from "../lib/markdown";

const MONO = Platform.select({ ios: "Menlo", default: "monospace" });

/** Mở liên kết trong bài: web mở bằng trình duyệt trong app, mailto mở ứng dụng thư. Chỉ nhận liên kết đã lọc. */
function openLink(href: string) {
  if (href.startsWith("mailto:")) {
    void Linking.openURL(href).catch(() => {});
    return;
  }
  void WebBrowser.openBrowserAsync(href).catch(() => {});
}

/**
 * Thân bài Markdown (chốt 2026-12-01: tự vẽ từ cây của `parseMarkdown`, không HTML, liên kết đã lọc). Chữ đọc Lora
 * 17/28; tiêu đề Be Vietnam Pro đậm; liên kết màu `link` có gạch chân (MASTER 2.1: không dùng màu `primary`).
 */
export function MarkdownView({ source }: { source: string }) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  return <Blocks blocks={blocks} />;
}

/** Bài soạn kiểu mạng xã hội (`PLAIN`): chữ thường Lora, giữ xuống dòng như lúc gõ. */
export function PlainContent({ source }: { source: string }) {
  const { colors } = useTheme();
  return <Text style={[reading.body, { color: colors.foreground }]}>{source}</Text>;
}

function Blocks({ blocks }: { blocks: MdBlock[] }) {
  return (
    <View style={styles.blocks}>
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </View>
  );
}

function Block({ block }: { block: MdBlock }) {
  const { colors } = useTheme();
  const body = [reading.body, { color: colors.foreground }];

  switch (block.type) {
    case "heading":
      return (
        <Text
          accessibilityRole="header"
          style={[
            block.level === 3 ? text.lg : text.xl,
            font.bold,
            styles.heading,
            { color: colors.foreground },
          ]}
        >
          <Inlines nodes={block.children} />
        </Text>
      );
    case "paragraph":
      return (
        <Text style={body}>
          <Inlines nodes={block.children} />
        </Text>
      );
    case "list":
      return (
        <View style={styles.list}>
          {block.items.map((item, index) => {
            const check = block.checks[index] ?? null;
            // Việc cần làm: ô đánh dấu thay cho dấu chấm, trình đọc màn hình đọc trạng thái
            const marker =
              check === null
                ? block.ordered
                  ? `${block.start + index}.`
                  : "•"
                : check
                  ? "☑"
                  : "☐";
            return (
              <View
                key={index}
                style={styles.listItem}
                accessibilityLabel={check === null ? undefined : check ? "Đã xong" : "Chưa xong"}
              >
                <Text
                  style={[body, styles.marker]}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  {marker}
                </Text>
                <View style={styles.listBody}>
                  <Blocks blocks={item} />
                </View>
              </View>
            );
          })}
        </View>
      );
    case "blockquote":
      return (
        <View style={[styles.quote, { borderLeftColor: colors.input }]}>
          <Blocks blocks={block.children} />
        </View>
      );
    case "code":
      return (
        <View style={[styles.codeBlock, { backgroundColor: colors.muted }]}>
          <Text style={[text.sm, { fontFamily: MONO, color: colors.foreground }]}>
            {block.text}
          </Text>
        </View>
      );
    case "hr":
      return <View style={[styles.hr, { backgroundColor: colors.border }]} />;
    case "table":
      return (
        <View style={[styles.table, { borderColor: colors.border }]}>
          {[block.header, ...block.rows].map((row, rowIndex) => (
            <View
              key={rowIndex}
              style={[
                styles.tableRow,
                rowIndex > 0 ? { borderTopColor: colors.border, borderTopWidth: 1 } : null,
              ]}
            >
              {row.map((cell, cellIndex) => (
                <Text
                  key={cellIndex}
                  style={[
                    text.sm,
                    rowIndex === 0 ? font.semibold : null,
                    styles.tableCell,
                    { color: colors.foreground },
                  ]}
                >
                  <Inlines nodes={cell} />
                </Text>
              ))}
            </View>
          ))}
        </View>
      );
  }
}

function Inlines({ nodes }: { nodes: MdInline[] }): ReactNode {
  const { colors } = useTheme();
  return nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return <Fragment key={index}>{node.text}</Fragment>;
      case "break":
        return <Fragment key={index}>{"\n"}</Fragment>;
      case "strong":
        return (
          <Text key={index} style={reading.semibold}>
            <Inlines nodes={node.children} />
          </Text>
        );
      case "em":
        return (
          <Text key={index} style={reading.italic}>
            <Inlines nodes={node.children} />
          </Text>
        );
      case "del":
        return (
          <Text key={index} style={styles.del}>
            <Inlines nodes={node.children} />
          </Text>
        );
      case "code":
        return (
          <Text key={index} style={{ fontFamily: MONO, backgroundColor: colors.muted }}>
            {node.text}
          </Text>
        );
      case "link": {
        const href = node.href;
        if (!href) return <Inlines key={index} nodes={node.children} />;
        return (
          <Text
            key={index}
            accessibilityRole="link"
            onPress={() => openLink(href)}
            style={[styles.link, { color: colors.link }]}
          >
            <Inlines nodes={node.children} />
          </Text>
        );
      }
    }
  });
}

const styles = StyleSheet.create({
  blocks: { gap: space[4] },
  heading: { marginTop: space[2] },
  list: { gap: space[2] },
  listItem: { flexDirection: "row", gap: space[2] },
  marker: { minWidth: 20 },
  listBody: { flex: 1 },
  quote: { borderLeftWidth: 3, paddingLeft: space[3] },
  codeBlock: { padding: space[3], borderRadius: radius.md },
  hr: { height: StyleSheet.hairlineWidth * 2 },
  table: { borderWidth: 1, borderRadius: radius.md, overflow: "hidden" },
  tableRow: { flexDirection: "row" },
  tableCell: { flex: 1, padding: space[2] },
  link: { textDecorationLine: "underline" },
  del: { textDecorationLine: "line-through" },
});
