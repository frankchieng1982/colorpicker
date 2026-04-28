"use strict";

const { BrowserWindow, nativeImage } = require("electron");

module.exports = (dirname, storage) => {
  let win;
  /**
   * [init]
   * @return {void} [new History]
   */
  let init = () => {
    if (win === null || win === undefined) { createWindow(); }
    else { win.show(); }
  };

  /**
   * [createWindow - create new Window]
   * @return {void}
   */
  let createWindow = () => {
    win = new BrowserWindow({
      frame: false,
      autoHideMenuBar: true,
      width: 400,
      height: 500,
      minHeight: 300,
      minWidth: 360,
      icon: nativeImage.createFromPath(`${dirname}/build/icon.png`),
      webPreferences: {
        preload: `${dirname}/preload.js`,
      },
    });

    win.loadURL(`file://${dirname}/views/history.html`);

    win.on("closed", () => {
      win = undefined;
    });

    win.on("focus", (event) => win.webContents.send("hasLooseFocus", false));
    win.on("blur", (event) => win.webContents.send("hasLooseFocus", true));
  };

  let getWindow = () => win;

  return {
    init: init,
    getWindow: getWindow,
  };
};
