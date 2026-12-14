// Tests the E5 library: ownership, reorder, publish and public reads.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { createMemoryRepository } from "./repository.js";

const config = {
  WEB_ORIGIN: "http://localhost:5173",
  API_RATE_LIMIT_MAX: 1000,
  DEMO_MODE: true,
  LLM_PROVIDER: "gemini",
  LLM_MODEL: "gemini-2.5-flash",
  PLANNER_MAX_TOKENS: 8000,
  PLANNER_MAX_CALLS: 5,
  SESSION_SECRET: "library-test-secret-value",
};

async function appFor() {
  const app = await buildApp({
    repository: createMemoryRepository(),
    config,
  });
  await app.ready();
  return app;
}

const traveller = (app) => request.agent(app.server);

const place = (id, name) => ({
  id,
  placeId: id,
  name,
  lat: 15.5,
  lng: 73.8,
  type: "attraction",
});

const guideInput = {
  title: "A slow week in Panaji",
  destination: { city: "Panaji", country: "India" },
  summary: "Lanes, bakeries and the river at dusk.",
  body: "First paragraph.\n\nSecond paragraph.",
  places: [
    { id: "gp-one", name: "Fontainhas", lat: 15.4989, lng: 73.8316, note: "" },
    { id: "gp-two", name: "Miramar", lat: 15.48, lng: 73.807, note: "" },
  ],
};

describe("library API", () => {
  it("lists the seeded guides for anyone", async () => {
    const app = await appFor();
    const response = await traveller(app).get("/api/guides");
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(23);
    expect(response.body.every((guide) => guide.status === "published")).toBe(
      true,
    );
    expect(response.body[0].places.length).toBeGreaterThan(0);
  });

  it("keeps saved places per visitor", async () => {
    const app = await appFor();
    const owner = traveller(app);
    const stranger = traveller(app);

    const saved = await owner.post("/api/saved").send(place("place-a", "A"));
    expect(saved.status).toBe(201);
    expect(saved.body.id).toBe("place-a");

    expect((await owner.get("/api/saved")).body).toHaveLength(1);
    expect((await stranger.get("/api/saved")).body).toHaveLength(0);

    expect((await stranger.delete("/api/saved/place-a")).status).toBe(404);
    expect((await owner.delete("/api/saved/place-a")).status).toBe(200);
    expect((await owner.get("/api/saved")).body).toHaveLength(0);
  });

  it("rejects another visitor's collection edits and keeps reorder order", async () => {
    const app = await appFor();
    const owner = traveller(app);
    const stranger = traveller(app);

    const created = await owner
      .post("/api/collections")
      .send({ name: "Goa ideas", description: "Slow days" });
    expect(created.status).toBe(201);
    const id = created.body.id;

    const first = await owner
      .post(`/api/collections/${id}/items`)
      .send(place("place-a", "A"));
    const second = await owner
      .post(`/api/collections/${id}/items`)
      .send(place("place-b", "B"));
    const itemIds = first.body.items.map((item) => item.id);

    expect((await stranger.get("/api/collections")).body).toHaveLength(0);
    expect(
      (
        await stranger
          .post(`/api/collections/${id}/reorder`)
          .send({ itemIds: [...itemIds].reverse() })
      ).status,
    ).toBe(404);
    expect(
      (await stranger.patch(`/api/collections/${id}`).send({ name: "Mine" }))
        .status,
    ).toBe(404);

    const reordered = await owner
      .post(`/api/collections/${id}/reorder`)
      .send({ itemIds: [second.body.items[1].id, itemIds[0]] });
    expect(reordered.status).toBe(200);
    expect(reordered.body.items.map((item) => item.placeId)).toEqual([
      "place-b",
      "place-a",
    ]);
    expect(reordered.body.items.map((item) => item.position)).toEqual([0, 1]);

    const invalid = await owner
      .post(`/api/collections/${id}/reorder`)
      .send({ itemIds: [itemIds[0]] });
    expect(invalid.status).toBe(400);
  });

  it("shares a collection only through its token", async () => {
    const app = await appFor();
    const owner = traveller(app);
    const created = await owner
      .post("/api/collections")
      .send({ name: "Share" });
    const shared = await owner.post(
      `/api/collections/${created.body.id}/share`,
    );
    expect(shared.body.token).toHaveLength(32);

    const publicRead = await traveller(app).get(
      `/api/collections/shared/${shared.body.token}`,
    );
    expect(publicRead.status).toBe(200);
    expect(publicRead.body.name).toBe("Share");
    expect(publicRead.body).not.toHaveProperty("ownerId");

    expect(
      (await traveller(app).get("/api/collections/shared/nope")).status,
    ).toBe(404);
  });

  it("publishes a draft before strangers can read it", async () => {
    const app = await appFor();
    const author = traveller(app);
    const stranger = traveller(app);

    const created = await author.post("/api/guides").send(guideInput);
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("draft");
    const { id, slug } = created.body;

    expect((await author.get(`/api/guides/${slug}`)).status).toBe(200);
    expect((await stranger.get(`/api/guides/${slug}`)).status).toBe(404);
    expect(
      (await stranger.get("/api/guides")).body.some((guide) => guide.id === id),
    ).toBe(false);

    expect(
      (
        await stranger
          .post(`/api/guides/${id}/publish`)
          .send({ published: true })
      ).status,
    ).toBe(404);

    const published = await author
      .post(`/api/guides/${id}/publish`)
      .send({ published: true });
    expect(published.body.status).toBe("published");
    expect(published.body.publishedAt).toBeTruthy();

    const readable = await stranger.get(`/api/guides/${slug}`);
    expect(readable.status).toBe(200);
    expect(readable.body.title).toBe(guideInput.title);

    const unpublished = await author
      .post(`/api/guides/${id}/publish`)
      .send({ published: false });
    expect(unpublished.body.status).toBe("draft");
    expect((await stranger.get(`/api/guides/${slug}`)).status).toBe(404);
  });

  it("strips markup from guide text and searches titles", async () => {
    const app = await appFor();
    const author = traveller(app);
    const created = await author.post("/api/guides").send({
      ...guideInput,
      title: "<b>Hampi</b> in two days",
      body: "<script>alert(1)</script>Stone and river.",
    });
    expect(created.body.title).toBe("Hampi in two days");
    expect(created.body.body).toBe("alert(1)Stone and river.");

    const found = await author.get("/api/guides/search?q=hampi");
    expect(found.body.map((guide) => guide.id)).toContain(created.body.id);
  });

  it("saves a guide's places into the library", async () => {
    const app = await appFor();
    const owner = traveller(app);
    const guides = await owner.get("/api/guides");
    const goa = guides.body.find(
      (guide) => guide.slug === "goa-beyond-the-beach",
    );

    const saved = await owner.post(`/api/guides/${goa.id}/save`);
    expect(saved.status).toBe(200);
    expect(saved.body.saved).toBe(goa.places.length);

    const library = await owner.get("/api/saved");
    expect(library.body).toHaveLength(goa.places.length);

    const again = await owner.post(`/api/guides/${goa.id}/save`);
    expect(again.body.saved).toBe(goa.places.length);
    expect((await owner.get("/api/saved")).body).toHaveLength(
      goa.places.length,
    );
  });
});
