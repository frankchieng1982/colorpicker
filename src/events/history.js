"use strict";

const { ipcMain } = require("electron");

module.exports = (storage, browsers, eventEmitter) => {
    const { colorpicker, history } = browsers;
    let win;

    ipcMain.on("init-history", (event) => {
        win = history.getWindow();
        let config = {};
        config.posButton = storage.get("buttonsPosition");
        config.typeButton = storage.get("buttonsType");
        config.colors = storage.get("colors", "history");
        config.maxCount = storage.get("maxCount", "history");

        event.sender.send("init", config);
    });

    ipcMain.on("minimize-history", (event) => win.minimize());
    ipcMain.on("maximize-history", (event, bool) => {
        if (bool) { return win.maximize(); }
        return win.unmaximize();
    });
    ipcMain.on("close-history", (event) => win.close());

    ipcMain.on("save-history", (event, colors) => {
        storage.add({ colors: colors }, "history");
        eventEmitter.emit("updateHistory", colors);
    });

    ipcMain.on("history-change-color", (event, color) =>
        colorpicker.getWindow().webContents.send("changeColor", color)
    );

    ipcMain.on("history-preview-color", (event, color) =>
        colorpicker.getWindow().webContents.send("previewColor", color)
    );

    const addToHistory = (color, source) => {
        let historyColors = storage.get("colors", "history") || [];
        let maxCount = storage.get("maxCount", "history") || 50;
        
        const now = Date.now();
        
        const existingIndex = historyColors.findIndex(h => h.hex === color);
        if (existingIndex !== -1 && !historyColors[existingIndex].pinned) {
            historyColors.splice(existingIndex, 1);
        }
        
        const newColor = {
            hex: color,
            source: source,
            timestamp: now,
            pinned: false
        };
        
        historyColors.unshift(newColor);
        
        const pinnedColors = historyColors.filter(c => c.pinned);
        const unpinnedColors = historyColors.filter(c => !c.pinned);
        
        while (unpinnedColors.length > maxCount - pinnedColors.length) {
            unpinnedColors.pop();
        }
        
        historyColors = pinnedColors.concat(unpinnedColors);
        
        storage.add({ colors: historyColors }, "history");
        
        if (history.getWindow()) {
            history.getWindow().webContents.send("updateHistory", historyColors);
        }
        
        eventEmitter.emit("updateHistory", historyColors);
    };

    eventEmitter.on("colorPicked", (color) => addToHistory(color, "picker"));
    eventEmitter.on("colorRandom", (color) => addToHistory(color, "random"));
    eventEmitter.on("colorClipboard", (color) => addToHistory(color, "clipboard"));

    return {
        addToHistory: addToHistory
    };
};
