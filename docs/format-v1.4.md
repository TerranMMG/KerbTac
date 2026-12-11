# KerbTac format v1.4 (formatRevision = 5)

<p align="center">
  <strong>简体中文</strong> &nbsp;·&nbsp; <a href="#english">English</a>
</p>

## 中文

本版基于 [v1.3](format-v1.3.md)，保留 ZIP + JSON 容器和 `formatVersion = 1`，
新录制写入 `formatRevision = 5`。播放器仍可读取 revision 1–4；未知字段应忽略。

### 战斗事件

- `weapon_change` 使用事件的 `vessel` 与 `ut` 标记选中武器的变更。
  `weapon` 是武器名称；省略或为 `null` 时表示清空选择。可选 `data.previousWeapon`
  记录变更前的名称（`null` 表示此前未选武器），供首次变更之前的回放使用。
  没有变更或缺少初始选择信息时，回退到 `loadout` 的第一项。
- `team_change` 的 `data.team` 保留 BDA 原始队名，即使 `data.side` 不变也可发出。
  可选 `data.previousTeam` 记录变更前的队名（`null` 表示此前未知），供首次变更
  之前的回放使用。旧录像缺少该字段时回退到 `vessel.team`。未知队名不推断红蓝阵营。

### 短命对象

`actors.json` 的 `actors[].guidance` 是可选字符串，描述 BDA 的目标感知方式：
`heat`、`radar`、`antirad`、`laser`、`gps`、`inertial` 或 `none`。
`none` 表示明确无目标制导；无法读取或识别时省略。它不表示制导律。

### 内置模型覆盖

回放端的可选 `models.json` 扩展仍为版本 `1`，不改变录制 revision。
在 `models` 数组之外，可添加 `roles` 数组，例如：

```json
{"version":1,"models":[],"roles":[{"vesselId":"vessel-id","modelRole":"sea.ship"}]}
```

`vesselId` 引用归档中的载具；每个载具最多一条覆盖。`modelRole` 必须是播放器支持的内置角色。
没有对应条目时按录制数据自动选择；同一载具若另有有效 OBJ/STL 绑定，优先显示该网格。
读入时逐条隔离无效覆盖并告警。只有内置覆盖时无需嵌入网格。

## English

This update extends [v1.3](format-v1.3.md). The ZIP + JSON container and `formatVersion = 1`
stay the same; new recordings use `formatRevision = 5`. The player still reads revisions 1–4.
Readers should ignore unknown fields.

### Combat events

- `weapon_change` marks a change in the selected weapon for `vessel` at `ut`.
  `weapon` holds the name; omission or `null` clears the selection. Optional
  `data.previousWeapon` records the selection before the change (`null` means none)
  for playback before the first change. With no changes or no initial selection
  information, the player falls back to the first `loadout` entry.
- `team_change` retains the original BDA team name in `data.team` and can occur
  even when `data.side` stays the same. Optional `data.previousTeam` holds the preceding
  team (`null` means unknown) for playback before the first change. Older recordings
  without this field fall back to `vessel.team`. Unknown names do not imply a red or blue side.

### Transient actors

The optional `actors[].guidance` string in `actors.json` describes the BDA targeting mode:
`heat`, `radar`, `antirad`, `laser`, `gps`, `inertial`, or `none`.
`none` is an explicit absence of targeting; unavailable or unrecognized modes are omitted.
This field does not describe the guidance law.

### Built-in model overrides

The optional player `models.json` extension stays at version `1` and does not change the
recording revision. Alongside `models`, it accepts an optional `roles` array (see the example
above). Each row binds one recorded `vesselId` to a supported built-in `modelRole`. Omit the
row for automatic model selection. A valid OBJ/STL binding for the same vessel takes display
priority. Invalid role rows are skipped with a warning. A roles-only archive needs no meshes.
