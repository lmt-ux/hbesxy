const path = require('node:path');
const light = process.env.HBESXY_LIGHT === '1';
module.exports = {
  outDir: light ? 'out-light' : 'out',
  packagerConfig: {
    name: light ? 'HBESXY Campus Light' : 'HBESXY Campus',
    executableName: light ? 'HBESXY-Campus-Light' : 'HBESXY-Campus',
    asar: true,
    ...(process.env.HBESXY_ELECTRON_ZIP_DIR ? { electronZipDir: process.env.HBESXY_ELECTRON_ZIP_DIR } : {}),
    extraResource: [path.join(__dirname, light ? 'renderer-light' : 'renderer')],
    ignore: [/^\/renderer(?:-light)?(?:\/|$)/, /^\/out(?:-light)?(?:\/|$)/, /^\/qa(?:\/|$)/, /^\/runtime-(download|mirror|inno)(?:\/|$)/],
  },
  makers: [
    { name: '@electron-forge/maker-squirrel', config: { name: light ? 'HBESXYCampusLight' : 'HBESXYCampus', title: light ? 'HBESXY Campus Light' : 'HBESXY Campus', setupExe: light ? 'HBESXY-Campus-Light-Setup-x64.exe' : 'HBESXY-Campus-Setup-x64.exe' } },
    { name: '@electron-forge/maker-zip', platforms: ['win32'] }
  ]
};
