const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The browser preview runs SQLite as WebAssembly.
config.resolver.assetExts.push('wasm');

module.exports = config;
