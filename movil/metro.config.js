const { getDefaultConfig } = require('expo/metro-config')
const path = require('node:path')
const config = getDefaultConfig(__dirname)
// Compartir las reglas de lectura locales con la aplicación anterior.
config.watchFolders = [...config.watchFolders, path.resolve(__dirname, '../app/src')]
module.exports = config
