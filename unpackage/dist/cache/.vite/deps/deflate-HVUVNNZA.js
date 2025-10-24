import {
  inflate_1
} from "./chunk-VYZRDWI4.js";
import {
  BaseDecoder
} from "./chunk-2L2V4IIN.js";
import "./chunk-UV5CTPV7.js";

// E:/Code/WebGIScode/Web-lifeline/node_modules/ol/node_modules/geotiff/dist-module/compression/deflate.js
var DeflateDecoder = class extends BaseDecoder {
  decodeBlock(buffer) {
    return inflate_1(new Uint8Array(buffer)).buffer;
  }
};
export {
  DeflateDecoder as default
};
//# sourceMappingURL=deflate-HVUVNNZA.js.map
