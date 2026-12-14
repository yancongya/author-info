import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ROOT, readJson } from "./lib/files.mjs";
import { createSchemaRegistry, loadManifest } from "./lib/schema-registry.mjs";
import { enrichProjects, resolveDeep, bindRoot } from "./lib/data-model.mjs";
import { runDataRules } from "./lib/data-rules.mjs";

const manifest = loadManifest();
const registry = createSchemaRegistry(manifest);

function loadDocs() {
  const docs = {};
  const paths = {};
  for (const [key, relPath] of Object.entries(manifest.datasets || {})) {
    docs[key] = readJson(path.join(ROOT, relPath));
    paths[key] = relPath;
  }
  return { docs, paths };
}

test("manifest declares a schema for every dataset", () => {
  for (const key of Object.keys(manifest.datasets || {})) {
    assert.ok(manifest.schemas?.datasets?.[key], `${key} should have a schema`);
  }
});

test("all declared datasets pass their own schemas", () => {
  const { docs } = loadDocs();
  for (const key of Object.keys(manifest.datasets || {})) {
    assert.deepEqual(registry.validate(key, docs[key]), [], `${key} should validate`);
  }
});

test("schema validator catches missing required and unknown fields", () => {
  const missing = registry.validate("profile", { name: "x" });
  assert.ok(missing.some((message) => message.includes("bio")), "missing bio should be reported");

  const doc = readJson(path.join(ROOT, manifest.datasets.profile));
  doc.unknown_field = true;
  const unknown = registry.validate("profile", doc);
  assert.ok(unknown.some((message) => message.includes("unknown_field")), "unknown field should be reported");
});

test("real data passes cross-file rules", () => {
  const { docs, paths } = loadDocs();
  const { errors } = runDataRules(docs, paths);
  assert.deepEqual(errors, []);
});

test("bindRoot / resolveDeep / enrichProjects resolve project links", () => {
  const { docs } = loadDocs();
  const root = bindRoot(docs);
  const resolved = resolveDeep({ email: "@site.contact.email" }, root);
  assert.equal(resolved.email, docs.site.contact.email);

  const projects = enrichProjects(root.projects, root);
  assert.equal(projects.ae_marketplace.url, docs.links.links.ae_marketplace.url);
  assert.equal(projects.ae_marketplace.name, docs.links.links.ae_marketplace.display_name);
});
