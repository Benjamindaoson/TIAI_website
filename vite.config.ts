import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { staticAssetsAdapter } from "@vinext/cloudflare/cache/static-assets-adapter";
import mdx from "@mdx-js/rollup";
import remarkFrontmatter from "remark-frontmatter";
import vinext from "vinext";

import { parseFrontmatter } from "./src/lib/frontmatter.ts";

const posts = mdx({ include: "**/content/posts/*.mdx", remarkPlugins: [remarkFrontmatter] });

export default defineConfig({
  plugins: [
    {
      ...posts,
      enforce: "pre",
      async transform(source, id) {
        const compiled = await posts.transform(source, id);
        if (!compiled) return;
        const { data } = parseFrontmatter(source);
        return { code: compiled.code + "\nexport const metadata = " + JSON.stringify(data) };
      },
    },
    vinext({
      cache: { cdn: staticAssetsAdapter() },
      prerender: { routes: "*" },
    }),
    cloudflare({ viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] } }),
  ],
});
