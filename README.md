# KerbTac / 坎迹

<p>
  <strong>English</strong> &nbsp;·&nbsp; <a href="#中文">简体中文</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="docs/format-v1.md#english">Format</a> &nbsp;·&nbsp;
  <a href="docs/README.md#english">Format index</a> &nbsp;·&nbsp;
  <a href="docs/DATA-NOTES.md#english">Data notes</a>
</p>

## English

**KerbTac** is a flight-data recorder and standalone 3D replay player for **Kerbal Space Program (KSP 1.12.5)**, inspired by Tacview.

It records continuous multi-vessel flight telemetry, staging, orbit segments, and optional **BDArmory Plus** combat events into a self-contained `.kerbtac` archive, and plays them back in a single offline HTML file—no server, no internet connection, and no external backend required.

- **KSP Compatibility:** `1.12.5.3190` (verified on Windows)
- **Optional BDArmory Plus:** `1.13.x` (loaded via reflection only; stock KSP works without BDA installed)
- **Archive Format:** `.kerbtac` (versioned ZIP + JSON, `v1` / revisions `1–5`; the current player supports all `v1` revisions)
- **Downloads:** [Releases](https://github.com/TerranMMG/KerbTac/releases) · [SpaceDock](https://spacedock.info/mod/4889/KerbTac)

---

### Features

#### Recorder (`KerbTac.dll`)
- **Continuous flight-scene recording:** Recording spans the entire flight session. Switching vessels does not stop recording or reset the timeline.
- **Distance- & warp-aware sampling:**
  - Active vessel sampled at 10 Hz by default.
  - Nearby loaded vessels scaled by distance.
  - Unloaded vessels within `0–100,000 km` recorded via position keyframes with high time-warp handling and 10% distance hysteresis.
- **Optional BDArmory Plus telemetry:** Captures gunfire, countermeasures, missiles/bombs (including targeting mode `guidance`), hits and kills, radar locks, weapon selection changes, raw BDA team names, and engine modes.
- **Automatic timeline & event detection:** Records flight phases, staging events, orbit segments, time gaps, and chapters automatically.

#### Offline 3D Player (`KerbTac-Player-v*.html`)
- **Zero-dependency single HTML file:** Powered by Three.js + WebGL in desktop Chrome/Chromium. Runs completely offline with no uploads or runtime network requests, and supports English and Chinese UI.
- **Flexible camera & playback controls:** Switch between External, Satellite, and Free cameras, with playback speeds from `0.25×` to `1000×`.
- **Tactical visualization:**
  - Configurable flight trails (`10 s` to `24 h`), AGL altitude walls, and velocity/heading vectors.
  - Nearby-priority and selected-only vessel labels.
  - Radar lock lines, per-shot gun tracers, and expanding/fading hit markers.
- **Vessel & munition models:** Includes built-in procedural models for vessels and munitions, per-vessel built-in shape overrides via `models.json`, and custom `OBJ`/`STL` model import (recommended with [Kerbal 3D Exporter](https://github.com/linuxgurugamer/Kerbal-3D-Exporter)).

---

### Quick Start

1. **Install:** Download `KerbTac-v*.zip` from [Releases](https://github.com/TerranMMG/KerbTac/releases) or [SpaceDock](https://spacedock.info/mod/4889/KerbTac) and extract it into your KSP root folder (the folder containing `KSP_x64.exe`). Verify that `GameData/KerbTac/Plugins/KerbTac.dll` exists. Always keep the recorder and player on the same version.
2. **Record:** In the flight scene, open the **KerbTac Recorder** toolbar button and click **Start** / **Stop**. Recordings are saved under `GameData/KerbTac/Recordings/<save>/`.
3. **Replay:** Click **Open replay player** in the mod window, or open `KerbTac-Player-v*.html` directly in Chrome/Chromium and drag & drop any `.kerbtac` file onto the page.

---

### Documentation

- **Format Specification:** [docs/format-v1.md](docs/format-v1.md#english) — Complete schema for `.kerbtac` archives, coordinate frames, events, and revisions `1–5`.
- **Data Notes & Caveats:** [docs/DATA-NOTES.md](docs/DATA-NOTES.md#english) — Sampling rates, coordinate conventions, and telemetry nuances.

---

### Known Limitations

- **BDArmory reflection:** Combat events are captured via reflection on a best-effort basis and depend on BDArmory Plus `1.13.x` internals.
- **Visual simplifications:** Lasers are rendered as tracers; `Hydra70` rockets are grouped under gunfire; countermeasure smoke and legacy explosion/shrapnel effects are not drawn.
- **Sampling & warp:** Base sampling is 10 Hz, using keyframes and sparse orbit segments during high time warp or for unloaded vessels.
- **Planet texture:** Uses a single 16K planet texture (32K/64K tiled LOD is not yet implemented).
- **Version pairing:** Keep the recorder and player matched to the same release version.

---

### License & Credits

Released under the **MIT License** — see [LICENSE](LICENSE).

Third-party libraries, assets, and Kerbin basemap attributions are listed in [NOTICE.md](NOTICE.md).

No KSP, Squad, or BDArmory binaries are redistributed in this repository.

---

<p>
  <a href="#english">English</a> &nbsp;·&nbsp; <strong>简体中文</strong>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="docs/format-v1.md">回放格式</a> &nbsp;·&nbsp;
  <a href="docs/README.md">格式索引</a> &nbsp;·&nbsp;
  <a href="docs/DATA-NOTES.md">数据说明</a>
</p>

## 中文

**KerbTac（坎迹）** 是面向 **Kerbal Space Program（KSP 1.12.5）** 的飞行数据记录器与独立 3D 回放器，灵感源自 Tacview。

它可以将飞行场景中的多载具遥测、分级、轨道段以及可选的 **BDArmory Plus** 战斗事件连续录制为自包含的 `.kerbtac` 归档文件，并通过单个离线 HTML 页面完成 3D 回放——无需服务器、无需联网、无需外部后端。

- **KSP 兼容性：** `1.12.5.3190`（已在 Windows 验证）
- **可选 BDArmory Plus：** `1.13.x`（仅通过反射读取；未安装 BDA 时原版 KSP 仍可正常使用）
- **归档格式：** `.kerbtac`（带版本号的 ZIP + JSON，`v1` / 修订版本 `1–5`；当前回放器兼容所有 `v1` 修订版本）
- **下载地址：** [Releases](https://github.com/TerranMMG/KerbTac/releases) · [SpaceDock](https://spacedock.info/mod/4889/KerbTac)

---

### 核心功能

#### 录制端（`KerbTac.dll`）
- **飞行场景全局连续录制：** 录制覆盖整个飞行会话，切换载具不会中断录制，也不会重置时间轴。
- **按距离与时间加速自适应采样：**
  - 当前控制载具默认以 10 Hz 采样。
  - 附近已加载载具按距离动态调节采样率。
  - `0–100,000 km` 范围内的未加载载具采用位置关键帧记录，并支持高倍时间加速与 10% 距离滞回。
- **可选 BDArmory Plus 战斗遥测：** 记录机炮射击、干扰弹/箔条、导弹与炸弹（含制导模式 `guidance`）、命中与击毁、雷达锁定、武器切换、原始 BDA 阵营名称及发动机模式。
- **自动阶段与事件识别：** 自动记录飞行阶段、分级事件、轨道段、时间间隙与章节标记。

#### 离线 3D 回放端（`KerbTac-Player-v*.html`）
- **零依赖单文件 HTML：** 基于 Three.js + WebGL，在桌面版 Chrome/Chromium 中即可运行；全程本地离线解析，不上传任何数据，不发起运行时网络请求，支持中英文界面切换。
- **多视角与变速回放：** 支持外部视角（External）、卫星视角（Satellite）和自由视角（Free），支持 `0.25×` 至 `1000×` 回放倍速。
- **战术可视化：**
  - 可配置轨迹尾迹（`10 s` 至 `24 h`）、AGL 高度墙与速度/朝向矢量。
  - 支持邻近优先显示与仅显示选中载具标签。
  - 渲染雷达锁定线、逐发机炮曳光弹以及扩散淡出的命中标记。
- **载具与弹药模型：** 内置程序化载具与弹药模型，支持通过 `models.json` 为指定载具覆盖内置外形，也支持导入自定义 `OBJ`/`STL` 模型（推荐配合 [Kerbal 3D Exporter](https://github.com/linuxgurugamer/Kerbal-3D-Exporter) 使用）。

---

### 快速开始

1. **安装：** 从 [Releases](https://github.com/TerranMMG/KerbTac/releases) 或 [SpaceDock](https://spacedock.info/mod/4889/KerbTac) 下载 `KerbTac-v*.zip`，解压到 KSP 游戏根目录（包含 `KSP_x64.exe` 的目录），确认存在 `GameData/KerbTac/Plugins/KerbTac.dll`。请保持录制端与回放端版本一致。
2. **录制：** 进入飞行场景后，点击工具栏中的 **KerbTac Recorder** 按钮，点击 **Start** / **Stop** 开始或结束录制。录制文件保存在 `GameData/KerbTac/Recordings/<存档名>/`。
3. **回放：** 在模组窗口中点击 **Open replay player**，或直接用 Chrome/Chromium 打开 `KerbTac-Player-v*.html`，将任意 `.kerbtac` 文件拖入页面即可播放。

---

### 文档

- **格式规范：** [docs/format-v1.md](docs/format-v1.md) — `.kerbtac` 归档结构、坐标系、事件定义与修订版本 `1–5` 的完整说明。
- **数据说明与注意事项：** [docs/DATA-NOTES.md](docs/DATA-NOTES.md) — 采样频率、坐标约定与遥测细节说明。

---

### 已知限制

- **BDArmory 反射机制：** 战斗事件通过反射尽力采集，依赖 BDArmory Plus `1.13.x` 内部结构。
- **视觉简化：** 激光按曳光弹轨迹绘制；`Hydra70` 火箭弹归类在机炮火力下；暂不绘制干扰烟雾以及旧版爆炸/破片特效。
- **采样与时间加速：** 基础采样率为 10 Hz，高倍时间加速或未加载载具采用关键帧与稀疏轨道段表示。
- **行星贴图：** 当前使用单张 16K 行星贴图（尚未实现 32K/64K 分块 LOD）。
- **版本匹配：** 请保持录制端与回放端处于同一发布版本。

---

### 许可与致谢

本项目基于 **MIT 协议** 开源，详见 [LICENSE](LICENSE)。

第三方库、资产及 Kerbin 底图署名详见 [NOTICE.md](NOTICE.md)。

本仓库不包含也不再分发任何 KSP、Squad 或 BDArmory 二进制文件。
