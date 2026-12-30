import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Catalog and account pages render per request. Only immutable build-time
// pages use this cache; publishing a post creates a new deployment.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
