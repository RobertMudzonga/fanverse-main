// metro.config.js
// Metro bundler configuration for Expo
// Uses default Expo Metro config with platform-specific file resolution

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

module.exports = config;

