import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Search, X } from "lucide-react";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";
import { searchAtlas } from "../../data/loaders/searchAtlas";
import { useAtlasStore } from "../../stores/useAtlasStore";

export function SearchPanel() {
  const open = useAtlasStore((s) => s.searchOpen);
  const query = useAtlasStore((s) => s.query);
  const filter = useAtlasStore((s) => s.filter);
  const setQuery = useAtlasStore((s) => s.setQuery);
  const setFilter = useAtlasStore((s) => s.setFilter);
  const setOpen = useAtlasStore((s) => s.setSearchOpen);
  const selectNode = useAtlasStore((s) => s.selectNode);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(
    () => searchAtlas(query, filter, 60),
    [query, filter],
  );
  const visibleResults = query.trim()
    ? [
        ...results.filter((item) => item.featured).slice(0, 12),
        ...results.filter((item) => !item.featured).slice(0, 6),
      ]
    : results.slice(0, 24);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 80);
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <motion.section
            className="search-panel glass-panel"
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ duration: 0.26 }}
            aria-label="全局搜索"
          >
            <div className="panel-topline">
              <span>EXPLORE THE ATLAS / 搜索宇宙</span>
              <button
                className="bare-button"
                onClick={() => setOpen(false)}
                aria-label="关闭搜索"
              >
                <X size={18} />
              </button>
            </div>
            <div className="search-input-wrap">
              <Search size={22} />
              <input
                ref={input}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索人物、概念、作品或事件…"
                aria-label="搜索知识节点"
              />
              <kbd>ESC</kbd>
            </div>
            <div className="filter-row">
              <button
                className={filter === "all" ? "active" : ""}
                onClick={() => setFilter("all")}
              >
                全部领域
              </button>
              {galaxies.map((g) => (
                <button
                  key={g.id}
                  className={filter === g.id ? "active" : ""}
                  onClick={() => setFilter(g.id)}
                >
                  {g.name}
                </button>
              ))}
            </div>
            <div className="search-results">
              <div className="section-label">
                {query ? "搜索结果" : "值得探索"}{" "}
                <span>SHOWING {visibleResults.length}</span>
              </div>
              {visibleResults.length ? (
                visibleResults.map((item) => (
                  <button
                    className="search-result"
                    key={item.node.id}
                    onClick={() => selectNode(item.node.id)}
                  >
                    <span
                      className="result-star"
                      style={{
                        background: galaxies.find((g) => g.id === item.galaxyId)
                          ?.color,
                      }}
                    />
                    <span className="result-copy">
                      <strong>{item.node.name}</strong>
                      <small>
                        {item.featured
                          ? item.node.description
                          : `演示知识坐标 · ${String(item.node.metadata?.主题 ?? galaxies.find((g) => g.id === item.galaxyId)?.name)}`}
                      </small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                ))
              ) : (
                <div className="empty-results">
                  没有找到匹配的星辰。试试更简短的关键词。
                </div>
              )}
            </div>
            <div className="search-hint">
              按 <kbd>/</kbd> 随时打开搜索 · 选择结果即可飞向目标
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
