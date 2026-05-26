const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Helps Metro resolve @react-navigation/* and other RN packages on Windows.
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];

module.exports = config;
