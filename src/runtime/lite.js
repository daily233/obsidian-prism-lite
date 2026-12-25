function mountLite(cfg) {
  const pending = new Map();
  let seq = 0;
  const bridge = {
    getMetrics(input) {
      const id = ++seq;
      return new Promise(resolve => {
        const timeout = setTimeout(() => finish(null), 12000);
        function finish(value) {
          clearTimeout(timeout);
          pending.delete(id);
          resolve(value);
        }
        pending.set(id, finish);
        window.__agPrismMetricsCall(JSON.stringify({ id, input }));
      });
    },
  };
  const reply = (id, result) => pending.get(id)?.(result);
  if (cfg.contextGuard === 'on' && cfg.telemetryModule === 'off') {
    window.__agPrismMetricsBridge = bridge;
    window.__agPrismMetricsResolve = reply;
  }
  const api = {
    getState: () => ({ cfg }),
    destroy() {
      for (const finish of pending.values()) finish(null);
      if (window.__agPrismMetricsBridge === bridge) delete window.__agPrismMetricsBridge;
      if (window.__agPrismMetricsResolve === reply) delete window.__agPrismMetricsResolve;
      window.__agDomBus?.dispose?.();
      delete window.__agDomBus;
      delete window.__agPrismDomBus;
      delete window.__agPrismPerfCaps;
      document.documentElement.removeAttribute('data-ag-prism');
      if (window.__agPrism === api) delete window.__agPrism;
      delete window.__agPrismLite;
    },
  };
  window.__agPrism = window.__agPrismLite = api;
  document.documentElement.setAttribute('data-ag-prism', 'lite');
  return true;
}
