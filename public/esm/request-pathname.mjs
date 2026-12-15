var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const trimRequestPathname = /* @__PURE__ */ __name((pathname) => {
  if (typeof pathname !== "string" || pathname.lastIndexOf("/") < 0) {
    throw Error("request.pathname is not a string or does not contain a '/' character.");
  }
  return pathname.substr(0, pathname.lastIndexOf("/"));
}, "trimRequestPathname");
export {
  trimRequestPathname
};
//# sourceMappingURL=request-pathname.mjs.map
