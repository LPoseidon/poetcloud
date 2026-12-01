import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";
import { useAtlasStore } from "../../stores/useAtlasStore";

export function NavigatorPanel() {
  const open = useAtlasStore((s) => s.navigatorOpen);
  const setOpen = useAtlasStore((s) => s.setNavigatorOpen);
  const focusGalaxy = useAtlasStore((s) => s.focusGalaxy);
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          className="navigator-panel glass-panel"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          aria-label="星系导航"
        >
          <div className="panel-topline">
            <span>GALAXY NAVIGATION / 星系导航</span>
            <button
              className="bare-button"
              onClick={() => setOpen(false)}
              aria-label="关闭导航"
            >
              <X size={17} />
            </button>
          </div>
          {galaxies.map((g, i) => (
            <button
              className="navigator-item"
              key={g.id}
              onClick={() => focusGalaxy(g.id)}
            >
              <span className="navigator-index">0{i + 1}</span>
              <span className="navigator-copy">
                <strong>{g.name}</strong>
                <small>{g.description}</small>
              </span>
              <span
                className="navigator-color"
                style={{ background: g.color }}
              />
              <ArrowUpRight size={18} />
            </button>
          ))}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
