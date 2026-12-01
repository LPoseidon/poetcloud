import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { atlas } from "../../algorithms/layout/generateAtlas";
import { atlasVisibleCount, particleRatio } from "../../utils/quality";
import { useAtlasStore, type Quality } from "../../stores/useAtlasStore";

function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="setting-row">
      <div>
        <strong>{label}</strong>
        <small>{hint}</small>
      </div>
      <button
        type="button"
        className={`toggle ${value ? "toggle--on" : ""}`}
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
      >
        <span />
      </button>
    </div>
  );
}

export function SettingsPanel() {
  const open = useAtlasStore((s) => s.settingsOpen);
  const setOpen = useAtlasStore((s) => s.setSettingsOpen);
  const quality = useAtlasStore((s) => s.quality);
  const setQuality = useAtlasStore((s) => s.setQuality);
  const reducedMotion = useAtlasStore((s) => s.reducedMotion);
  const setReducedMotion = useAtlasStore((s) => s.setReducedMotion);
  const showLinks = useAtlasStore((s) => s.showLinks);
  const setShowLinks = useAtlasStore((s) => s.setShowLinks);
  const paused = useAtlasStore((s) => s.paused);
  const setPaused = useAtlasStore((s) => s.setPaused);
  const performance = useAtlasStore((s) => s.performance);
  const autoLow = useAtlasStore((s) => s.autoLow);
  const renderedCount = atlasVisibleCount(
    atlas.categoryIndex,
    atlas.nodes,
    particleRatio(quality, autoLow),
  );
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          className="settings-panel glass-panel"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          aria-label="显示设置"
        >
          <div className="panel-topline">
            <span>DISPLAY SETTINGS / 显示设置</span>
            <button
              className="bare-button"
              onClick={() => setOpen(false)}
              aria-label="关闭设置"
            >
              <X size={17} />
            </button>
          </div>
          <div className="setting-group">
            <label>画质等级</label>
            <div className="quality-options">
              {(["auto", "low", "medium", "high"] as Quality[]).map(
                (value, i) => (
                  <button
                    key={value}
                    className={quality === value ? "active" : ""}
                    onClick={() => setQuality(value)}
                  >
                    {["自动", "低", "中", "高"][i]}
                  </button>
                ),
              )}
            </div>
            <small>自动模式会在帧率偏低时减少粒子与后期效果。</small>
          </div>
          <Toggle
            label="减少动态效果"
            hint="缩短镜头动画并停止星光闪烁"
            value={reducedMotion}
            onChange={setReducedMotion}
          />
          <Toggle
            label="显示关联连线"
            hint="选中星辰后展示知识联系"
            value={showLinks}
            onChange={setShowLinks}
          />
          <Toggle
            label="暂停背景动画"
            hint="冻结星空的缓慢呼吸"
            value={paused}
            onChange={setPaused}
          />
          <div className="performance-readout">
            <span>实时渲染指标</span>
            <strong>
              {performance
                ? `${performance.fps} FPS · ${performance.calls} draw calls / frame`
                : "测量中…"}
            </strong>
            <small>
              {renderedCount.toLocaleString()} particles ·{" "}
              {performance
                ? `${performance.geometries} geometries · ${performance.textures} textures${performance.heapMb === null ? "" : ` · ${performance.heapMb} MB JS`}`
                : "测量中…"}
              {quality === "auto" && autoLow ? " · 已降低画质" : ""}
            </small>
            <small>WebGL 不提供精确的 GPU 内存读数。</small>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
