// Custom Jest environment that extends jsdom and adds Node 18+ Fetch API globals
// needed by MSW v2.
const JsdomEnvironment = require('jest-environment-jsdom').default;

class CustomEnvironment extends JsdomEnvironment {
  async setup() {
    await super.setup();

    // Expose Node's native Fetch API into the jsdom global
    // (jsdom does not include Fetch API by default)
    // globalThis here is the REAL Node globalThis (not the jsdom proxy)
    const g = this.global;
    const nodeGlobals = {
      fetch: globalThis.fetch,
      Request: globalThis.Request,
      Response: globalThis.Response,
      Headers: globalThis.Headers,
      FormData: globalThis.FormData,
      ReadableStream: globalThis.ReadableStream,
      WritableStream: globalThis.WritableStream,
      TransformStream: globalThis.TransformStream,
      TextEncoder: globalThis.TextEncoder,
      TextDecoder: globalThis.TextDecoder,
      BroadcastChannel: globalThis.BroadcastChannel,
    };

    for (const [key, value] of Object.entries(nodeGlobals)) {
      if (value !== undefined) {
        g[key] = value;
      }
    }
  }
}

module.exports = CustomEnvironment;
