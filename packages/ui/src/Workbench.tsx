import type { ReactNode } from "react";
import type { PluginName } from "@maguanovel/core";

export interface WorkbenchPlugin {
  name: PluginName;
  label: string;
  /** 数据目录是否存在 / 是否就绪 */
  ready: boolean;
  /** 一句话摘要，显示在左栏 */
  summary: string;
}

export interface WorkbenchPanel {
  id: string;
  title: string;
  render: () => ReactNode;
}

export interface WorkbenchProps {
  title: string;
  plugins: WorkbenchPlugin[];
  draft: string;
  onDraftChange: (value: string) => void;
  panels: WorkbenchPanel[];
}

const colors = {
  bg: "#f6f4ef",
  panel: "#ffffff",
  border: "#e2ddd3",
  text: "#2b2620",
  muted: "#8b8378",
  accent: "#7c5cff",
  ok: "#3f9d6b",
  idle: "#c9c2b5",
};

const styles = {
  root: {
    display: "grid",
    gridTemplateColumns: "240px 1fr 320px",
    height: "100vh",
    background: colors.bg,
    color: colors.text,
    fontFamily:
      '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
  } as const,
  col: {
    borderRight: `1px solid ${colors.border}`,
    padding: "16px 14px",
    overflowY: "auto" as const,
  } as const,
  colRight: {
    borderLeft: `1px solid ${colors.border}`,
    padding: "16px 14px",
    overflowY: "auto" as const,
  } as const,
  title: { fontSize: 15, fontWeight: 700, marginBottom: 14 } as const,
  plugin: (ready: boolean) => ({
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 10px",
    marginBottom: 6,
    borderRadius: 8,
    background: colors.panel,
    border: `1px solid ${colors.border}`,
    fontSize: 13,
  }),
  dot: (ready: boolean) => ({
    width: 8,
    height: 8,
    borderRadius: 4,
    background: ready ? colors.ok : colors.idle,
    flexShrink: 0,
  }),
  editorWrap: { padding: "16px 20px", display: "flex", flexDirection: "column" as const, minWidth: 0 } as const,
  textarea: {
    flex: 1,
    width: "100%",
    resize: "none" as const,
    border: `1px solid ${colors.border}`,
    borderRadius: 10,
    padding: 18,
    fontSize: 15,
    lineHeight: 1.9,
    background: colors.panel,
    color: colors.text,
    outline: "none",
  },
  panelBox: {
    background: colors.panel,
    border: `1px solid ${colors.border}`,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  muted: { color: colors.muted, fontSize: 12 } as const,
};

export function Workbench(props: WorkbenchProps) {
  const { title, plugins, draft, onDraftChange, panels } = props;

  return (
    <div style={styles.root}>
      <aside style={styles.col}>
        <div style={styles.title}>{title}</div>
        <div style={{ ...styles.muted, marginBottom: 8 }}>插件</div>
        {plugins.map((p) => (
          <div key={p.name} style={styles.plugin(p.ready)} title={p.summary}>
            <span style={styles.dot(p.ready)} />
            <span style={{ fontWeight: 600 }}>{p.label}</span>
            <span style={{ marginLeft: "auto", ...styles.muted }}>{p.ready ? "就绪" : "未连接"}</span>
          </div>
        ))}
        <div style={{ ...styles.muted, marginTop: 16 }}>
          各插件只写自己的 .dsh-novel-* 目录
        </div>
      </aside>

      <main style={styles.editorWrap}>
        <div style={{ display: "flex", alignItems: "baseline", marginBottom: 10 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>正文</div>
          <div style={{ marginLeft: "auto", ...styles.muted }}>{draft.length} 字</div>
        </div>
        <textarea
          style={styles.textarea}
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder="在这里写第一章……"
        />
      </main>

      <aside style={styles.colRight}>
        {panels.length === 0 ? (
          <div style={styles.muted}>没有可用的面板</div>
        ) : (
          panels.map((panel) => (
            <section key={panel.id} style={styles.panelBox}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{panel.title}</div>
              <div style={{ fontSize: 13, lineHeight: 1.7 }}>{panel.render()}</div>
            </section>
          ))
        )}
      </aside>
    </div>
  );
}
