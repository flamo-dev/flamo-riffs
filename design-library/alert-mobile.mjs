import { createHash } from 'node:crypto';



const resourceId = 'flamo.templates.alert-mobile-advanced-detail';
const version = '0.1.1';
const resourceRef = `flamo://design-resources/${resourceId}@${version}`;
const sessionID = 9300;
const rootNodeId = `${sessionID}:1`;

const colors = {
  canvas: '#07111F',
  panel: '#0D1A2C',
  panelStrong: '#122239',
  panelSoft: '#0A1627',
  border: '#22344D',
  borderStrong: '#365071',
  white: '#F7FAFF',
  text: '#E8EEF8',
  muted: '#8FA2BC',
  subtle: '#5F7695',
  critical: '#FF5A64',
  criticalSoft: '#3A1B29',
  warning: '#FFB84D',
  warningSoft: '#34291C',
  info: '#4DC7FF',
  infoSoft: '#143044',
  success: '#45D29A',
  successSoft: '#14362F',
  primary: '#FF6B4A',
  primaryDark: '#D94C32',
};

function rgb(hex) {
  const value = hex.replace('#', '');
  return {
    r: Number.parseInt(value.slice(0, 2), 16) / 255,
    g: Number.parseInt(value.slice(2, 4), 16) / 255,
    b: Number.parseInt(value.slice(4, 6), 16) / 255,
    a: 1,
  };
}

const nodes = [];
let localID = 1;

function guid(id) {
  return { sessionID, localID: id };
}

function paint(hex, opacity = 1) {
  return {
    type: 'SOLID',
    color: rgb(hex),
    opacity,
    visible: true,
    blendMode: 'NORMAL',
  };
}

function geometry(width, height) {
  return [{
    commands: ['M', 0, 0, 'L', width, 0, 'L', width, height, 'L', 0, height, 'L', 0, 0],
    styleID: 0,
    windingRule: 'NONZERO',
  }];
}

function roundedGeometry(width, height, radius) {
  const clamped = Math.min(Math.max(radius, 0), Math.min(width, height) / 2);
  const inner = clamped * (1 - 0.5522847498307936);
  return [{
    commands: [
      'M', 0, clamped,
      'C', 0, inner, inner, 0, clamped, 0,
      'L', width - clamped, 0,
      'C', width - inner, 0, width, inner, width, clamped,
      'L', width, height - clamped,
      'C', width, height - inner, width - inner, height, width - clamped, height,
      'L', clamped, height,
      'C', inner, height, 0, height - inner, 0, height - clamped,
      'L', 0, clamped,
    ],
    styleID: 0,
    windingRule: 'NONZERO',
  }];
}

function transform(x, y) {
  return { m00: 1, m01: 0, m02: x, m10: 0, m11: 1, m12: y };
}

function baseChild(name, type, x, y, width, height) {
  const id = ++localID;
  return {
    id,
    node: {
      guid: guid(id),
      parentIndex: {
        guid: guid(1),
        position: String(id - 2).padStart(8, '0'),
      },
      type,
      name,
      visible: true,
      opacity: 1,
      size: { x: width, y: height },
      transform: transform(x, y),
    },
  };
}

function roundedRect(name, x, y, width, height, fill, radius = 12, stroke = null, strokeWeight = 1) {
  const { node } = baseChild(name, 'ROUNDED_RECTANGLE', x, y, width, height);
  Object.assign(node, {
    fillGeometry: roundedGeometry(width, height, radius),
    fillPaints: [paint(fill)],
    cornerRadius: radius,
    rectangleTopLeftCornerRadius: radius,
    rectangleTopRightCornerRadius: radius,
    rectangleBottomLeftCornerRadius: radius,
    rectangleBottomRightCornerRadius: radius,
    strokePaints: stroke ? [paint(stroke)] : [],
    strokeWeight: stroke ? strokeWeight : 0,
    strokeAlign: 'INSIDE',
    strokeJoin: 'MITER',
  });
  nodes.push(node);
  return node;
}

function rect(name, x, y, width, height, fill) {
  const { node } = baseChild(name, 'RECTANGLE', x, y, width, height);
  Object.assign(node, {
    fillGeometry: geometry(width, height),
    fillPaints: [paint(fill)],
    strokePaints: [],
    strokeWeight: 0,
    strokeAlign: 'INSIDE',
    strokeJoin: 'MITER',
  });
  nodes.push(node);
  return node;
}

function textNode(name, characters, x, y, width, height, size, color, weight = 'Regular', align = 'LEFT') {
  const { node } = baseChild(name, 'TEXT', x, y, width, height);
  const bold = weight === 'Bold';
  Object.assign(node, {
    textData: { characters },
    fontName: {
      family: 'Microsoft YaHei',
      style: weight,
      postscript: bold ? 'MicrosoftYaHei-Bold' : 'MicrosoftYaHei',
    },
    fontSize: size,
    lineHeight: { units: 'PERCENT', value: 135 },
    letterSpacing: { units: 'PERCENT', value: 0 },
    textAlignVertical: 'CENTER',
    textAlignHorizontal: align,
    textAutoResize: 'NONE',
    fillPaints: [paint(color)],
    strokeWeight: 0,
    strokeAlign: 'OUTSIDE',
    strokeJoin: 'MITER',
  });
  nodes.push(node);
  return node;
}

function pill(name, label, x, y, width, fill, foreground, selected = false) {
  roundedRect(`${name} Background`, x, y, width, 32, fill, 16, selected ? foreground : null, 1);
  textNode(`${name} Label`, label, x, y, width, 32, 12, foreground, selected ? 'Bold' : 'Regular', 'CENTER');
}

function statCard(name, value, label, x, accent, accentSoft) {
  roundedRect(`${name} Card`, x, 142, 110, 82, colors.panel, 14, colors.border);
  roundedRect(`${name} Indicator`, x + 12, 14 + 142, 8, 8, accent, 4);
  textNode(`${name} Value`, value, x + 14, 164, 82, 30, 24, colors.white, 'Bold');
  textNode(`${name} Label`, label, x + 14, 194, 82, 20, 11, colors.muted);
  roundedRect(`${name} Tint`, x + 76, 154, 22, 22, accentSoft, 11);
}

function alertCard(index, data, y) {
  const selected = index === 1;
  roundedRect(`Alert ${index} Card`, 16, y, 358, 124, selected ? colors.panelStrong : colors.panel, 16, selected ? data.accent : colors.border, selected ? 1.5 : 1);
  if (selected) roundedRect(`Alert ${index} Active Rail`, 16, y + 18, 4, 88, data.accent, 2);
  roundedRect(`Alert ${index} Severity Dot`, 30, y + 22, 8, 8, data.accent, 4);
  textNode(`Alert ${index} Severity`, data.severity, 44, y + 14, 64, 24, 11, data.accent, 'Bold');
  textNode(`Alert ${index} Time`, data.time, 282, y + 14, 76, 24, 11, colors.muted, 'Regular', 'RIGHT');
  textNode(`Alert ${index} Title`, data.title, 30, y + 42, 320, 28, 15, colors.white, 'Bold');
  roundedRect(`Alert ${index} Service Chip`, 30, y + 78, 112, 26, colors.panelSoft, 8, colors.border);
  textNode(`Alert ${index} Service`, data.service, 38, y + 78, 96, 26, 10, colors.muted, 'Regular', 'CENTER');
  textNode(`Alert ${index} Metric`, data.metric, 154, y + 78, 98, 26, 11, data.accent, 'Bold');
  textNode(`Alert ${index} Assignee`, data.assignee, 258, y + 78, 100, 26, 10, colors.subtle, 'Regular', 'RIGHT');
}

function infoRow(index, label, value, y) {
  textNode(`Detail Row ${index} Label`, label, 34, y, 88, 24, 11, colors.muted);
  textNode(`Detail Row ${index} Value`, value, 126, y, 224, 24, 12, colors.text, 'Bold', 'RIGHT');
}

function timelineItem(index, time, title, detail, y, accent) {
  roundedRect(`Timeline ${index} Dot`, 38, y + 7, 10, 10, accent, 5);
  textNode(`Timeline ${index} Time`, time, 62, y, 54, 24, 11, colors.muted, 'Bold');
  textNode(`Timeline ${index} Title`, title, 118, y, 232, 24, 12, colors.text, 'Bold');
  textNode(`Timeline ${index} Detail`, detail, 62, y + 26, 288, 36, 10, colors.subtle);
}

nodes.push({
  guid: guid(1),
  type: 'FRAME',
  name: 'H5 Alert Center — List and Advanced Detail',
  visible: true,
  opacity: 1,
  size: { x: 390, y: 1840 },
  transform: transform(0, 0),
  fillGeometry: geometry(390, 1840),
  fillPaints: [paint(colors.canvas)],
  clipsContent: true,
  strokeWeight: 0,
  strokeAlign: 'INSIDE',
  strokeJoin: 'MITER',
});

// Header and live state.
rect('Header Wash', 0, 0, 390, 128, colors.panelSoft);
roundedRect('Brand Mark', 16, 24, 32, 32, colors.primary, 10);
textNode('Brand Mark Glyph', '!', 16, 24, 32, 32, 18, colors.white, 'Bold', 'CENTER');
textNode('Page Title', '告警中心', 60, 22, 180, 34, 22, colors.white, 'Bold');
roundedRect('Live Status', 296, 26, 78, 28, colors.successSoft, 14, colors.success);
roundedRect('Live Dot', 308, 36, 8, 8, colors.success, 4);
textNode('Live Label', '实时', 320, 26, 42, 28, 11, colors.success, 'Bold', 'CENTER');
textNode('Page Subtitle', '全域服务健康态势 · 最近更新 09:48', 16, 68, 340, 24, 12, colors.muted);
roundedRect('Sync Badge', 16, 98, 178, 24, colors.panelStrong, 12);
textNode('Sync Badge Text', '● 数据已同步  8 秒前', 28, 98, 154, 24, 10, colors.info);

// Summary cards.
statCard('Critical', '03', '严重告警', 16, colors.critical, colors.criticalSoft);
statCard('Pending', '08', '待处理', 134, colors.warning, colors.warningSoft);
statCard('Recovered', '24', '今日恢复', 252, colors.success, colors.successSoft);

// Filters.
textNode('Filter Label', '筛选', 16, 244, 42, 32, 12, colors.subtle, 'Bold');
pill('Filter All', '全部 12', 62, 244, 76, colors.panelStrong, colors.white, true);
pill('Filter Critical', '严重 3', 146, 244, 76, colors.criticalSoft, colors.critical);
pill('Filter Pending', '待处理 8', 230, 244, 88, colors.warningSoft, colors.warning);
roundedRect('Filter More', 326, 244, 48, 32, colors.panel, 16, colors.border);
textNode('Filter More Label', '•••', 326, 242, 48, 32, 14, colors.muted, 'Bold', 'CENTER');

textNode('Alert List Header', '告警列表', 16, 296, 160, 32, 18, colors.white, 'Bold');
textNode('Alert List Sort', '按时间排序  ↓', 246, 300, 128, 24, 11, colors.muted, 'Regular', 'RIGHT');

[
  { severity: 'P0 严重', time: '2 分钟前', title: 'CPU 持续高负载', service: 'core-db-07', metric: '96.8%  ↑', assignee: '未分派', accent: colors.critical },
  { severity: 'P1 高危', time: '8 分钟前', title: '请求错误率快速升高', service: 'edge-gateway', metric: '12.4%  ↑', assignee: '陈远', accent: colors.warning },
  { severity: 'P1 高危', time: '16 分钟前', title: 'P99 延迟超过服务阈值', service: 'payment-api', metric: '1.84s  ↑', assignee: '值班组 A', accent: colors.warning },
  { severity: 'P2 提醒', time: '28 分钟前', title: '备份任务执行延迟', service: 'storage-backup', metric: '+18 min', assignee: '自动处理中', accent: colors.info },
].forEach((item, index) => alertCard(index + 1, item, 340 + index * 136));

// Advanced details for the selected alert.
rect('Section Divider', 16, 892, 358, 1, colors.border);
textNode('Advanced Detail Header', '高级详情', 16, 914, 160, 34, 19, colors.white, 'Bold');
roundedRect('Selected Badge', 278, 916, 96, 28, colors.criticalSoft, 14, colors.critical);
textNode('Selected Badge Label', 'P0 · 处理中', 278, 916, 96, 28, 11, colors.critical, 'Bold', 'CENTER');

roundedRect('Detail Summary Card', 16, 962, 358, 266, colors.panel, 18, colors.borderStrong);
textNode('Detail Alarm Name', 'CPU 持续高负载', 34, 980, 230, 32, 17, colors.white, 'Bold');
textNode('Detail Resource', 'core-db-07  ·  prod / cn-east-1', 34, 1012, 290, 24, 11, colors.muted);
roundedRect('Current Metric', 34, 1054, 94, 78, colors.criticalSoft, 14);
textNode('Current Metric Value', '96.8%', 34, 1062, 94, 34, 22, colors.critical, 'Bold', 'CENTER');
textNode('Current Metric Label', '当前 CPU', 34, 1096, 94, 22, 10, colors.muted, 'Regular', 'CENTER');
roundedRect('Average Metric', 136, 1054, 94, 78, colors.panelSoft, 14, colors.border);
textNode('Average Metric Value', '91.4%', 136, 1062, 94, 34, 19, colors.text, 'Bold', 'CENTER');
textNode('Average Metric Label', '5 分钟均值', 136, 1096, 94, 22, 10, colors.muted, 'Regular', 'CENTER');
roundedRect('Threshold Metric', 238, 1054, 118, 78, colors.panelSoft, 14, colors.border);
textNode('Threshold Metric Value', '> 85%', 238, 1062, 118, 34, 19, colors.warning, 'Bold', 'CENTER');
textNode('Threshold Metric Label', '触发阈值', 238, 1096, 118, 22, 10, colors.muted, 'Regular', 'CENTER');

const barHeights = [18, 25, 22, 31, 38, 44, 49, 55, 60, 58, 66, 63];
barHeights.forEach((height, index) => {
  const accent = index > 7 ? colors.critical : index > 4 ? colors.warning : colors.info;
  roundedRect(`CPU Trend Bar ${index + 1}`, 36 + index * 26, 1218 - height, 12, height, accent, 4);
});
textNode('CPU Trend Label', '过去 12 分钟 CPU 使用率', 34, 1133, 240, 18, 10, colors.subtle);
textNode('CPU Trend Peak', '峰值 98.2%', 270, 1133, 86, 18, 10, colors.critical, 'Bold', 'RIGHT');

roundedRect('Detail Facts Card', 16, 1230, 358, 172, colors.panel, 18, colors.border);
textNode('Detail Facts Header', '告警信息', 34, 1244, 160, 28, 14, colors.white, 'Bold');
infoRow(1, '首次触发', '今天 09:42:16', 1278);
infoRow(2, '持续时间', '6 分 18 秒', 1308);
infoRow(3, '影响范围', '订单查询 · 约 2.4k 用户', 1338);
infoRow(4, '告警策略', 'CPU / 5m / P0', 1368);

roundedRect('Timeline Card', 16, 1406, 358, 237, colors.panel, 18, colors.border);
textNode('Timeline Header', '事件时间线', 34, 1420, 160, 28, 14, colors.white, 'Bold');
rect('Timeline Rail', 42, 1464, 2, 124, colors.borderStrong);
timelineItem(1, '09:42', '指标越过阈值', 'CPU 连续 5 分钟高于 85%，触发 P0 告警。', 1456, colors.critical);
timelineItem(2, '09:44', '自动升级', '错误率同步上升，告警升级至核心值班组。', 1518, colors.warning);
timelineItem(3, '09:46', '值班响应', '陈远已接收通知，正在检查慢查询与锁等待。', 1580, colors.success);

roundedRect('Recommendation Card', 16, 1644, 358, 108, colors.infoSoft, 18, colors.info);
textNode('Recommendation Header', '处置建议', 34, 1658, 120, 26, 14, colors.info, 'Bold');
textNode('Recommendation 1', '01  检查慢查询与当前锁等待', 34, 1688, 306, 22, 11, colors.text, 'Bold');
textNode('Recommendation 2', '02  比对近 15 分钟部署与流量变化', 34, 1714, 306, 22, 11, colors.text, 'Bold');

roundedRect('Acknowledge Button', 16, 1772, 218, 52, colors.primary, 14);
textNode('Acknowledge Button Label', '确认并接管告警', 16, 1772, 218, 52, 14, colors.white, 'Bold', 'CENTER');
roundedRect('Ticket Button', 244, 1772, 130, 52, colors.panelStrong, 14, colors.borderStrong);
textNode('Ticket Button Label', '创建工单', 244, 1772, 130, 52, 14, colors.text, 'Bold', 'CENTER');

const textOverrides = nodes
  .filter((node) => node.type === 'TEXT')
  .map((node) => node.textData.characters);

const fontRequirements = [
  {
    family: 'Microsoft YaHei',
    style: 'Regular',
    postScriptName: 'MicrosoftYaHei',
    fallback: ['Arial', 'sans-serif'],
    required: true,
  },
  {
    family: 'Microsoft YaHei',
    style: 'Bold',
    postScriptName: 'MicrosoftYaHei-Bold',
    fallback: ['Arial', 'sans-serif'],
    required: true,
  },
];

const manifest = {
  schemaVersion: '0.1',
  resourceRef,
  resourceId,
  version,
  name: 'H5 Alert Center — List and Advanced Detail',
  kind: 'template',
  searchable: true,
  source: {
    projectId: 'codex-local',
    projectName: 'Flamo Local Design Resources',
    pageId: `${sessionID}:0`,
    pageName: 'Operations',
    rootNodeId,
    compiledAt: '2026-07-31T00:00:00.000Z',
  },
  classification: {
    publisher: 'flamo',
    designLanguage: 'flamo-operations-dark',
    platformFamily: 'mobile-web',
    systemRelease: 'local-generated',
    roles: ['template', 'operations', 'alert-center', 'advanced-detail'],
    tags: ['h5', 'mobile', 'alert', 'alarm', 'incident', 'monitoring', 'list', 'advanced detail', '告警'],
  },
  closure: {
    nodeCount: nodes.length,
    referencedNodeCount: 0,
    variableCount: 0,
    imageCount: 0,
    fontCount: fontRequirements.length,
  },
  quality: {
    minimumScore: 85,
    visualEvidence: 'unavailable',
  },
};

const fragment = {
  schemaVersion: '0.1',
  sourceResourceRef: resourceRef,
  rootNodeId,
  nodes,
};

const figmaRoot = {
  schemaVersion: '0.1',
  rootNodeId,
  nodes: nodes.map((node, order) => ({
    sourceNodeId: `${sessionID}:${node.guid.localID}`,
    ...(node.guid.localID === 1 ? {} : { parentSourceNodeId: rootNodeId }),
    sourcePageId: `${sessionID}:0`,
    order,
    node,
  })),
  referencedNodeIds: [],
  imageHashes: [],
  blobHashes: [],
  variableIds: [],
};

const files = {
  'manifest.json': manifest,
  'contract.generated.json': {
    schemaVersion: '0.1',
    variants: {},
    textOverrides,
    componentProperties: [],
    slots: [],
  },
  'contract.overlay.json': { schemaVersion: '0.1', overrides: {} },
  'dependencies.json': {
    schemaVersion: '0.1',
    rootNodeId,
    nodeReferences: [],
    variableReferences: [],
    variableCollectionReferences: [],
    imageReferences: [],
    fontRequirements,
    diagnostics: [],
    nativeArtifactNodeCount: nodes.length,
  },
  'evidence/semantic.json': {
    schemaVersion: '0.1',
    passed: true,
    nodeCount: nodes.length,
    diagnostics: [],
    nativeArtifactNodeCount: nodes.length,
  },
  'evidence/source.json': {
    schemaVersion: '0.1',
    pageId: `${sessionID}:0`,
    rootNodeId,
    sourceProject: 'codex-local',
  },
  'evidence/visual.json': {
    schemaVersion: '0.1',
    status: 'unavailable',
    reason: 'Runtime render is collected after materialization.',
  },
  'fonts/requirements.json': {
    schemaVersion: '0.1',
    policy: 'fail-required-allow-declared-fallback',
    fonts: fontRequirements,
  },
  'materializations/figma/root.json': figmaRoot,
  'materializations/flamo/artifact-fragment.json': fragment,
  'tokens/variables.json': {
    format: 'flamo-tokens-v0',
    schemaVersion: '0.1',
    variables: {
      bindings: {},
      collections: {},
      defaults: { activeModesByCollectionId: {} },
      variables: {},
    },
  },
};

export function buildAlertMobilePack() {
  const entries = Object.fromEntries(Object.entries(files).map(([name, value]) => [
    name, Buffer.from(JSON.stringify(value, null, 2) + '\n'),
  ]));
  const hashes = Object.fromEntries(Object.keys(entries).sort().map(name => [
    name, createHash('sha256').update(entries[name]).digest('hex'),
  ]));
  const checksums = { schemaVersion: '0.1', algorithm: 'sha256', files: hashes };
  entries['checksums.json'] = Buffer.from(JSON.stringify(checksums, null, 2) + '\n');
  return { manifest, entries };
}
