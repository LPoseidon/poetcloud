import React from "react";

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error("Infinite Atlas rendering error", error);
  }
  render() {
    if (this.state.failed)
      return (
        <div className="fallback">
          <span className="fallback-icon">✧</span>
          <h1>星图暂时无法渲染</h1>
          <p>请刷新页面，或尝试关闭浏览器的硬件加速限制。</p>
          <button onClick={() => location.reload()}>重新加载</button>
        </div>
      );
    return this.props.children;
  }
}
