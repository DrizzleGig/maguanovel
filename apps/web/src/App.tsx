import { useMemo, useState } from "react";
import { Workbench } from "@maguanovel/ui";
import type { WorkbenchPlugin } from "@maguanovel/ui";
import type { PluginDescriptor } from "@maguanovel/core";

/** 本地演示数据；后续由 PluginAdapter 从各插件目录读取 */
const PLUGINS: PluginDescriptor[] = [
  { name: "kit", version: "0.7.3", dataDir: ".dsh-novel-kit", capabilities: ["workbench", "import"] },
  { name: "reader", version: "0.0.1", dataDir: ".dsh-novel-reader", capabilities: ["review"] },
  { name: "persona", version: "0.0.1", dataDir: ".dsh-novel-persona", capabilities: ["constraints"] },
  { name: "character", version: "0.0.1", dataDir: ".dsh-novel-character", capabilities: ["chat"] },
  { name: "image", version: "0.0.1", dataDir: ".dsh-novel-image", capabilities: ["prompt"] },
  { name: "adult", version: "0.0.1", dataDir: ".dsh-novel-adult", capabilities: ["routing"] },
];

const LABELS: Record<string, string> = {
  kit: "写作工作台",
  reader: "AI 读者",
  persona: "人设约束",
  character: "角色对话",
  image: "图像",
  adult: "成人模式",
};

const SAMPLE = `第一章 雨夜

雨从傍晚开始下，一直没停。巷口的灯坏了三个月，没人来修。

沈砚站在屋檐下，听见身后有人踩水走近。她没有回头。`;

export function App() {
  const [draft, setDraft] = useState(SAMPLE);

  const plugins: WorkbenchPlugin[] = useMemo(
    () =>
      PLUGINS.map((p) => ({
        name: p.name,
        label: LABELS[p.name] ?? p.name,
        ready: p.name === "kit" || p.name === "reader",
        summary: `${p.dataDir} · ${p.capabilities.join(", ")}`,
      })),
    [],
  );

  const panels = useMemo(
    () => [
      {
        id: "reader",
        title: "AI 读者（演示）",
        render: () => (
          <div>
            <p style={{ margin: "0 0 8px" }}>追更读者：这一章悬念立住了，想知道沈砚在等谁。</p>
            <p style={{ margin: 0, color: "#8b8378" }}>反馈会带原文定位；主观感受与事实错误分开。</p>
          </div>
        ),
      },
      {
        id: "persona",
        title: "人设约束（演示）",
        render: () => (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>作者视角：保持冷峻短句</li>
            <li>主角：沈砚不轻易示弱</li>
          </ul>
        ),
      },
    ],
    [],
  );

  return (
    <Workbench
      title="MaguaNovel"
      plugins={plugins}
      draft={draft}
      onDraftChange={setDraft}
      panels={panels}
    />
  );
}
