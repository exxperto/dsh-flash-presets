// 客户端界面本地化回归：默认中文、俄文/英文切换、实时语言切换与组合包侧栏文案。
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
let failed = 0;
const ok = (name, cond, extra) => {
  if (!cond) { console.error("✗ " + name + (extra === undefined ? "" : "  -> " + JSON.stringify(extra))); failed += 1; }
  else console.log("✓ " + name);
};

let loaded = null;
let seq = 0;
async function loadClient(rel) {
  loaded = null;
  globalThis.window = { __ModuleLoader__: { load: (m) => { loaded = m; } } };
  await import(pathToFileURL(join(HERE, rel)).href + "?i18n=" + (++seq));
  return loaded.factory(() => ({}));
}

function makeLocale(active) {
  let current = active;
  const listeners = new Set();
  return {
    getSnapshot: () => ({ active: current, locales: [], revision: 0 }),
    getLocale: () => ({ active: current }),
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    set(next) { current = next; for (const fn of [...listeners]) fn({ active: current }); },
    listenerCount: () => listeners.size,
  };
}

function applyClient(mod, locale) {
  const registered = [];
  const cleanups = [];
  const ctx = {
    ...(locale ? { locale } : {}),
    slots: {
      inject: (_name, fn) => fn(),
      register: (meta, comp) => { registered.push({ meta, comp }); return () => {}; },
    },
    effect: (fn) => { const off = fn(); if (typeof off === "function") cleanups.push(off); return off; },
    get: (name) => (name === "locale" ? locale : undefined),
  };
  mod.apply(ctx);
  return {
    registered,
    section: () => registered.find((r) => r.meta.name === "settings.section"),
    cleanup: () => { for (const fn of cleanups) fn(); },
  };
}

// 1) 没有 DSH locale 服务（独立测试 / 旧宿主）：保持原中文，避免破坏既有行为。
{
  const mod = await loadClient("../lib/client.js");
  const app = applyClient(mod, null);
  ok("无 locale 服务时默认中文", mod.__phaseText("planning", "light") === "计划中" && mod.__phaseText("armed", "assess") === "研判");
  ok("无 locale 服务时设置侧栏仍为「计划模式」", app.section().meta.label() === "计划模式", app.section().meta.label());
  app.cleanup();
}

// 2) 俄语：阶段标签、格式化、设置页和纯函数输出全部本地化。
{
  const mod = await loadClient("../lib/client.js");
  const locale = makeLocale("ru");
  const app = applyClient(mod, locale);
  ok("俄语阶段标签", mod.__phaseText("planning", "light") === "Планирование…"
    && mod.__phaseText("armed", "assess") === "Оценка"
    && mod.__phaseText("executing", "assess") === "Выполнение…");
  ok("俄语设置分区标签", JSON.stringify(mod.__SETTINGS_TABS.map((t) => t.label))
    === JSON.stringify(["Режим планирования", "Управление контекстом", "Компоненты и расширения"]));
  ok("俄语设置侧栏标签", app.section().meta.label() === "Режим планирования", app.section().meta.label());
  ok("俄语保存提示带数量占位", mod.__formatLiveSyncNote({ syncedAgents: 2, readOnlyAgents: 0 }).includes("активных диалогов: 2"));
  const h = mod.__formatCoreHealth({ version: "0.4.4", installed: true, active: true, mode: "patched", targets: ["glob", "grep"], scopes: 2 });
  ok("俄语运行状态摘要", h.badge === "Оптимизация параллельности включена"
    && h.hint.includes("glob / grep — параллельное чтение помечено автоматически (активных диалогов: 2)"), h);
  ok("俄语预设来源徽标", mod.__presetSourceBadge({ effective: { auto: false }, sources: {} }, {}).text === "Автосжатие выключено");

  // 语言热切换：同一实例随 DSH locale 变化重新读取文案。
  locale.set("en");
  ok("切换到英语后阶段标签实时变化", mod.__phaseText("planning", "light") === "Planning…"
    && mod.__phaseText("armed", "assess") === "Assess");
  ok("切换到英语后设置标签实时变化", app.section().meta.label() === "Plan mode"
    && JSON.stringify(mod.__SETTINGS_TABS.map((t) => t.label)) === JSON.stringify(["Plan mode", "Context management", "Components & extensions"]));
  locale.set("zh");
  ok("切回中文后恢复原标签", mod.__phaseText("planning", "light") === "计划中" && app.section().meta.label() === "计划模式");
  app.cleanup();
  ok("apply 通过 ctx.effect 注册了语言订阅清理", locale.listenerCount() === 0, locale.listenerCount());
}

// 3) 英语与未知语言回退：非中文未知语言回退英语。
{
  const mod = await loadClient("../lib/client.js");
  const app = applyClient(mod, makeLocale("en"));
  ok("英语阶段标签", mod.__phaseText("planning", "assess") === "Assessing…" && mod.__phaseText("executing", "off") === "Executing…");
  ok("英语设置侧栏", app.section().meta.label() === "Plan mode", app.section().meta.label());
  app.cleanup();
  const modDe = await loadClient("../lib/client.js");
  const appDe = applyClient(modDe, makeLocale("de"));
  ok("未知语言回退英语", modDe.__phaseText("planning", "light") === "Planning…", modDe.__phaseText("planning", "light"));
  appDe.cleanup();
}

// 4) 组合包入口：同一套文案，侧栏升级为「Пресеты Flash / Flash presets / Flash 预设」。
{
  const mod = await loadClient("../../../lib/client.js");
  const locale = makeLocale("ru");
  const app = applyClient(mod, locale);
  ok("组合包俄语侧栏", app.section().meta.label() === "Пресеты Flash", app.section().meta.label());
  ok("组合包俄语标题与预设名映射", mod.__phaseText("planned", "off") === "План готов");
  locale.set("en");
  ok("组合包英语侧栏", app.section().meta.label() === "Flash presets", app.section().meta.label());
  locale.set("zh");
  ok("组合包中文侧栏", app.section().meta.label() === "Flash 预设", app.section().meta.label());
  app.cleanup();
}

if (failed > 0) { console.error("i18n: " + failed + " failed"); process.exit(1); }
console.log("i18n: all passed");
