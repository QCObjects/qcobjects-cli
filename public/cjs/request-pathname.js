"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.trimRequestPathname = void 0;
/**
 * Trim a request pathname to its directory prefix without accepting malformed input.
 *
 * A root `/` is valid: its last slash index is 0 and trimming returns an empty
 * string for the existing response fallback to normalize. Null, undefined,
 * empty, and slashless values are rejected instead of being silently routed to
 * that fallback.
 */
const trimRequestPathname = (pathname) => {
    if (typeof pathname !== "string" || pathname.lastIndexOf("/") < 0) {
        throw Error("request.pathname is not a string or does not contain a '/' character.");
    }
    return pathname.substr(0, pathname.lastIndexOf("/"));
};
exports.trimRequestPathname = trimRequestPathname;
//# sourceMappingURL=request-pathname.js.map