import {describe,expect,it} from "vitest";
import {chooseHlsEngine} from "./runtime";

describe("HLS engine selection",()=>{
 it("prefers hls.js on Chromium even when canPlayType returns maybe",()=>{
  expect(chooseHlsEngine(true,"maybe")).toBe("hls.js");
 });
 it("prefers hls.js when native HLS is unavailable but MSE is supported",()=>{
  expect(chooseHlsEngine(true,"")).toBe("hls.js");
 });
 it("uses native HLS when hls.js is unavailable and the browser reports support",()=>{
  expect(chooseHlsEngine(false,"probably")).toBe("native");
  expect(chooseHlsEngine(false,"maybe")).toBe("native");
 });
 it("reports unsupported when neither playback engine is available",()=>{
  expect(chooseHlsEngine(false,"")).toBe("unsupported");
  expect(chooseHlsEngine(false,"no")).toBe("unsupported");
 });
});
