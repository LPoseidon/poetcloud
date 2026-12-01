import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, X } from "lucide-react";
import { atlas } from "../../algorithms/layout/generateAtlas";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";
import { useAtlasStore } from "../../stores/useAtlasStore";

export function DetailPanel() {
  const selectedId = useAtlasStore((s) => s.selectedId);
  const escape = useAtlasStore((s) => s.escape);
  const selectNode = useAtlasStore((s) => s.selectNode);
  const focusGalaxy = useAtlasStore((s) => s.focusGalaxy);
  const item = selectedId ? atlas.byId.get(selectedId) : null;
  const galaxy = galaxies.find((g) => g.id === item?.galaxyId);
  const related =
    item?.node.relatedIds
      .map((id) => atlas.byId.get(id))
      .filter((entry): entry is NonNullable<typeof entry> => !!entry) ?? [];
  const parent = item?.node.parentId
    ? atlas.byId.get(item.node.parentId)
    : null;
  return (
    <AnimatePresence>
      {item && galaxy && (
        <motion.aside
          className="detail-panel glass-panel"
          initial={{ x: 35, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 35, opacity: 0 }}
          transition={{ duration: 0.34, ease: "easeOut" }}
          aria-label={`${item.node.name}详情`}
        >
          <div className="panel-topline">
            <span>
              ATLAS / OBJECT {String(item.index + 1).padStart(5, "0")}
            </span>
            <button
              className="bare-button"
              onClick={escape}
              aria-label="关闭详情"
            >
              <X size={18} />
            </button>
          </div>
          <div
            className="detail-orbit"
            style={{ "--accent": galaxy.color } as React.CSSProperties}
          >
            <span />
            <i />
            <b />
          </div>
          <p className="eyebrow" style={{ color: galaxy.accent }}>
            {galaxy.english} · {item.featured ? "FEATURED STAR" : "ATLAS INDEX"}
          </p>
          <h2>{item.node.name}</h2>
          <p className="detail-description">{item.node.description}</p>
          <div className="detail-divider" />
          <div className="detail-facts">
            <div>
              <span>所属星系</span>
              <strong>{galaxy.name}</strong>
            </div>
            <div>
              <span>重要度</span>
              <strong>{Math.round(item.node.importance * 100)} / 100</strong>
            </div>
            {Object.entries(item.node.metadata ?? {})
              .slice(0, 3)
              .map(([key, value]) => (
                <div key={key}>
                  <span>{key}</span>
                  <strong>{String(value)}</strong>
                </div>
              ))}
          </div>
          {(parent || related.length > 0) && (
            <div className="related-section">
              <p className="section-label">
                相邻星辰{" "}
                <span>{related.length + (parent ? 1 : 0)} CONNECTIONS</span>
              </p>
              {parent && (
                <button
                  className="related-item"
                  onClick={() => selectNode(parent.node.id)}
                >
                  <span>
                    {parent.node.name}
                    <small>所属主题</small>
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              )}
              {related.slice(0, 5).map((entry) => (
                <button
                  className="related-item"
                  key={entry.node.id}
                  onClick={() => selectNode(entry.node.id)}
                >
                  <span>
                    {entry.node.name}
                    <small>
                      {galaxies.find((g) => g.id === entry.galaxyId)?.name}
                    </small>
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              ))}
            </div>
          )}
          <button
            className="detail-footer"
            onClick={() => focusGalaxy(galaxy.id)}
          >
            <ArrowLeft size={15} /> 浏览整个{galaxy.name}
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
