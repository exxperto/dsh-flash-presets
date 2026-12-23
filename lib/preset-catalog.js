// 发行包的现役 ID、展示元数据与无手动配置时的默认压缩阈值。历史及退役别名只在 legacy-preset-map.json 维护。
export const DEFAULT_RETAIN_TOKENS = 20000;

export const PRESET_CATALOG = Object.freeze([
  Object.freeze({
    id: 'flash-lean-ptc-v3-5',
    name: 'Flash Lean v3.5',
    role: 'Приоритет эффективности',
    description: 'Профиль по умолчанию (13 строгих правил, 25% / 20K), адаптивные гибридные инструменты',
    defaultRatio: 0.25,
    defaultRetainTokens: DEFAULT_RETAIN_TOKENS,
    defaultAuto: true,
    order: 27,
  }),
  Object.freeze({
    id: 'flash-lean-ptc-v3-5-balance',
    name: 'Flash Lean v3.5 balance',
    role: 'Сложные длинные задачи',
    description: 'Сбалансированный профиль (4 базовых правила, 35% / 20K), для сложной диагностики, рефакторинга и длинного контекста',
    defaultRatio: 0.35,
    defaultRetainTokens: DEFAULT_RETAIN_TOKENS,
    defaultAuto: true,
    order: 30,
  }),
]);

export const PRESET_RATIOS = Object.freeze(
  Object.fromEntries(PRESET_CATALOG.map((p) => [p.id, p.defaultRatio])),
);
export const PRESET_IDS = Object.freeze(Object.keys(PRESET_RATIOS));
// v3.5 balance 仅随插件管理器（组合包）安装；v3.5 在组合包内使用自适应混合工具，脚本式纯 YAML 安装自动切为原生 PTC。
export const BUNDLE_ONLY_PRESET_IDS = Object.freeze(['flash-lean-ptc-v3-5-balance']);
export const STANDALONE_PRESET_IDS = Object.freeze(PRESET_IDS.filter(id => !BUNDLE_ONLY_PRESET_IDS.includes(id)));

export function presetMetaOf(id) {
  return PRESET_CATALOG.find((p) => p.id === id) ?? null;
}

export function defaultRatioFor(id) {
  return Object.hasOwn(PRESET_RATIOS, id) ? PRESET_RATIOS[id] : PRESET_RATIOS['flash-lean-ptc-v3-5'];
}
