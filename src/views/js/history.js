"use strict";

let cm;
let historyColors = [];
let colorHelper;

document.addEventListener(
    "DOMContentLoaded",
    () => window.api.send("init-history"),
    false
);

window.api.on("init", (event, config) => {
    cm = new ContextMenu();
    colorHelper = new Color(0, 0, 0);
    historyColors = config.colors || [];
    
    if (config.posButton === "right") {
        document.querySelector(".toolbar").classList.add("setRight");
    }
    cm.initButtonsType(config.typeButton, "history");
    initEvents();
    renderColors();
});

window.api.on("updateHistory", (event, colors) => {
    historyColors = colors;
    renderColors();
});

window.api.on("hasLooseFocus", (event, looseFocus) =>
    document.querySelector("html").classList.toggle("blured", looseFocus)
);

window.api.on("changeTypeIcons", (event, type) =>
    cm.initButtonsType(type, "history")
);

window.api.on("changePosition", (event, position) => {
    if (position === "right") {
        document.querySelector(".toolbar").classList.add("setRight");
    }
    else { document.querySelector(".toolbar").classList.remove("setRight"); }
});

function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) {
        return "Just now";
    }
    if (diff < 3600000) {
        const mins = Math.floor(diff / 60000);
        return `${mins} min${mins > 1 ? 's' : ''} ago`;
    }
    if (diff < 86400000) {
        const hours = Math.floor(diff / 3600000);
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    }
    
    return date.toLocaleDateString(undefined, { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatRGB(hex) {
    colorHelper.setColorFromHex(hex);
    return `rgb(${colorHelper.red}, ${colorHelper.green}, ${colorHelper.blue})`;
}

function renderColors() {
    const list = document.querySelector("#colors-list");
    const emptyState = document.querySelector("#empty-state");
    
    if (!historyColors || historyColors.length === 0) {
        list.innerHTML = "";
        emptyState.classList.add("active");
        return;
    }
    
    emptyState.classList.remove("active");
    
    let html = "";
    for (let colorData of historyColors) {
        const pinnedClass = colorData.pinned ? "pinned" : "";
        const pinnedBtnClass = colorData.pinned ? "pinned" : "";
        const timeStr = formatTime(colorData.timestamp);
        const rgbStr = formatRGB(colorData.hex);
        
        html += `
            <div class="color-item ${pinnedClass}" data-hex="${colorData.hex}" data-pinned="${colorData.pinned}">
                <div class="color-preview" style="background: ${colorData.hex}"></div>
                <div class="color-info">
                    <div class="color-hex">${colorData.hex}</div>
                    <div class="color-rgb">${rgbStr}</div>
                </div>
                <div class="color-meta">
                    <span class="color-source">${colorData.source}</span>
                    <span class="color-time">${timeStr}</span>
                </div>
                <div class="color-actions">
                    <button class="action-btn pin-btn ${pinnedBtnClass}" title="${colorData.pinned ? 'Unpin' : 'Pin'}">
                        <i class="fas fa-thumbtack"></i>
                    </button>
                    <button class="action-btn delete" title="Delete">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </div>
        `;
    }
    
    list.innerHTML = html;
    bindColorEvents();
}

function bindColorEvents() {
    const colorItems = document.querySelectorAll(".color-item");
    
    for (let item of colorItems) {
        item.addEventListener("click", (e) => {
            if (e.target.closest(".action-btn")) return;
            const hex = item.getAttribute("data-hex");
            window.api.send("history-change-color", hex);
        });
        
        item.addEventListener("mouseenter", () => {
            const hex = item.getAttribute("data-hex");
            window.api.send("history-preview-color", hex);
        });
        
        const pinBtn = item.querySelector(".pin-btn");
        pinBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const hex = item.getAttribute("data-hex");
            togglePin(hex);
        });
        
        const deleteBtn = item.querySelector(".delete");
        deleteBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const hex = item.getAttribute("data-hex");
            deleteColor(hex);
        });
    }
}

function togglePin(hex) {
    const colorIndex = historyColors.findIndex(c => c.hex === hex);
    if (colorIndex !== -1) {
        historyColors[colorIndex].pinned = !historyColors[colorIndex].pinned;
        saveHistory();
        renderColors();
    }
}

function deleteColor(hex) {
    const colorIndex = historyColors.findIndex(c => c.hex === hex);
    if (colorIndex !== -1) {
        historyColors.splice(colorIndex, 1);
        saveHistory();
        renderColors();
    }
}

function clearUnpinned() {
    const pinnedColors = historyColors.filter(c => c.pinned);
    historyColors = pinnedColors;
    saveHistory();
    renderColors();
}

function saveHistory() {
    window.api.send("save-history", historyColors);
}

function initEvents() {
    const clearBtn = document.querySelector("#clear_button");
    if (clearBtn) {
        clearBtn.addEventListener("click", () => clearUnpinned());
    }
}
