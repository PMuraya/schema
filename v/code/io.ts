//
//The io classes now live in schema/v/io/io.ts, the only io implementation.
//Why this file remains: apps that import schema/v/code/io.js, e.g., outlook,
//keep working without changes. New code should import from schema/v/io/io.js
export * from "../io/io.js";
