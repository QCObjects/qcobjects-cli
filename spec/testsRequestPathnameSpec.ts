#!/usr/bin/env node
/* eslint-disable no-undef */
import URL from "node:url";
import { trimRequestPathname } from "../src/request-pathname";

describe("trimRequestPathname", () => {
  it("preserves the existing valid-path behavior", () => {
    expect(trimRequestPathname("/")).toBe("");
    expect(trimRequestPathname("/favicon.ico")).toBe("");
    expect(trimRequestPathname("/manifest.json")).toBe("");
    expect(trimRequestPathname("/css/style.css")).toBe("/css");
    expect(trimRequestPathname("/foo/")).toBe("/foo");
    expect(trimRequestPathname("/foo/bar")).toBe("/foo");
  });

  it("fails closed for null, undefined, empty, and slashless pathnames", () => {
    for (const pathname of [null, undefined, "", "foo"]) {
      expect(() => trimRequestPathname(pathname)).toThrowError(
        "request.pathname is not a string or does not contain a '/' character."
      );
    }
  });

  it("fails closed for a malformed absolute request target", () => {
    const parsed = URL.parse("http://");
    expect(parsed.pathname).toBeNull();
    expect(() => trimRequestPathname(parsed.pathname)).toThrowError(
      "request.pathname is not a string or does not contain a '/' character."
    );
  });
});
