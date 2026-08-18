import { describe, it, expect } from "vitest";
import { validateBlogSlug } from "@/lib/cmsData";

describe("validateBlogSlug (PAW-SEO-SLUGS)", () => {
  it("accepts clean single-topic ascii slugs", () => {
    expect(validateBlogSlug("dog-boarding")).toBeNull();
    expect(validateBlogSlug("choosing-dog-trainer")).toBeNull();
    expect(validateBlogSlug("puppy-training")).toBeNull();
  });

  it("accepts a single-word non-ascii (Hebrew) slug", () => {
    expect(validateBlogSlug("וטרינר")).toBeNull();
  });

  it("rejects keyword-stuffed comma+space slugs", () => {
    expect(validateBlogSlug("פנסיון, פנסיון אילוף, פנסיון ביתי")).not.toBeNull();
    expect(validateBlogSlug("אילוף כלבים, מאלף כלבים, מאלפת כלבים")).not.toBeNull();
  });

  it("rejects a slug with a plain space", () => {
    expect(validateBlogSlug("חנות חיות")).not.toBeNull();
    expect(validateBlogSlug("dog boarding")).not.toBeNull();
  });

  it("rejects a slug with a comma but no space", () => {
    expect(validateBlogSlug("a,b")).not.toBeNull();
  });

  it("rejects an empty slug", () => {
    expect(validateBlogSlug("")).not.toBeNull();
    expect(validateBlogSlug("   ")).not.toBeNull();
  });
});
