
    const state = {
      projectSettings: {
        paperSize: "A4",
        orientation: "portrait",
        photosPerPage: 4,
        imageFit: "contain",
        outputQuality: "standard"
      },
      projectMeta: {
        caseName: "",
        date: ""
      },
      photos: [],
      b90Text: ""
    };

    let suppressRender = false;
    let previewRenderSerial = 0;

    const els = {};
    const outputQualityProfiles = {
      original: null,
      clear: { maxEdge: 2200, jpegQuality: 0.86 },
      standard: { maxEdge: 1400, jpegQuality: 0.76 }
    };

    document.addEventListener("DOMContentLoaded", () => {
      cacheElements();
      bindEvents();

      const today = new Date().toISOString().slice(0, 10);
      els.projectDate.value = today;
      state.projectMeta.date = today;

      renderAll();
    });

    function cacheElements() {
      els.fileInput = document.getElementById("file-input");
      els.dropZone = document.getElementById("drop-zone");
      els.editorGrid = document.getElementById("editor-grid");
      els.photoCount = document.getElementById("photo-count");
      els.previewDesk = document.getElementById("preview-desk");
      els.previewZoom = document.getElementById("preview-zoom");
      els.zoomLabel = document.getElementById("zoom-label");
      els.projectCaseName = document.getElementById("project-case-name");
      els.projectDate = document.getElementById("project-date");
      els.guideModal = document.getElementById("guide-modal");
      els.b90ImportBtn = document.getElementById("b90-import-btn");
      els.b90FileInput = document.getElementById("b90-file-input");
      els.b90TextArea = document.getElementById("b90-text-area");
    }

    function bindEvents() {
      els.fileInput.addEventListener("change", (event) => {
        addFiles(event.target.files);
        event.target.value = "";
      });

      ["dragenter", "dragover"].forEach((eventName) => {
        els.dropZone.addEventListener(eventName, (event) => {
          event.preventDefault();
          els.dropZone.classList.add("dragover");
        });
      });

      ["dragleave", "drop"].forEach((eventName) => {
        els.dropZone.addEventListener(eventName, (event) => {
          event.preventDefault();
          els.dropZone.classList.remove("dragover");
        });
      });

      els.dropZone.addEventListener("drop", (event) => {
        addFiles(event.dataTransfer.files);
      });

      window.addEventListener("dragover", preventFileDropNavigation);
      window.addEventListener("drop", preventFileDropNavigation);

      document.querySelectorAll(".segmented").forEach((group) => {
        group.addEventListener("click", (event) => {
          const button = event.target.closest("button[data-value]");
          if (!button) return;
          setLayoutSetting(group.dataset.setting, button.dataset.value);
        });
      });

      document.querySelectorAll("[data-preset]").forEach((button) => {
        button.addEventListener("click", () => applyPreset(button.dataset.preset));
      });

      els.projectCaseName.addEventListener("input", updateMetaInfo);
      els.projectDate.addEventListener("change", updateMetaInfo);
      els.previewZoom.addEventListener("input", () => changeZoom(els.previewZoom.value));

      document.getElementById("mock-btn").addEventListener("click", loadMockData);
      document.getElementById("print-btn").addEventListener("click", triggerPrint);
      document.getElementById("guide-btn").addEventListener("click", openGuideModal);
      document.getElementById("csv-btn").addEventListener("click", exportCSV);
      document.getElementById("reset-overrides-btn").addEventListener("click", resetNumberingOverrides);
      document.getElementById("clear-btn").addEventListener("click", clearAllPhotos);
      document.getElementById("modal-close").addEventListener("click", closeGuideModal);
      els.guideModal.addEventListener("click", (event) => {
        if (event.target === els.guideModal) closeGuideModal();
      });

      els.editorGrid.addEventListener("click", handleEditorClick);
      els.editorGrid.addEventListener("input", handleEditorInput);
      els.editorGrid.addEventListener("keydown", handleEditorKeydown);

      els.b90ImportBtn.addEventListener("click", () => els.b90FileInput.click());
      els.b90FileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
          const buffer = event.target.result;
          let text = "";
          try {
            const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
            text = utf8Decoder.decode(buffer);
          } catch (err) {
            const big5Decoder = new TextDecoder("big5");
            text = big5Decoder.decode(buffer);
          }
          state.b90Text = text;
          els.b90TextArea.value = text;
          renderPrintPreview();
          els.b90FileInput.value = "";
        };
        reader.readAsArrayBuffer(file);
      });
      els.b90TextArea.addEventListener("input", () => {
        state.b90Text = els.b90TextArea.value;
        renderPrintPreview();
      });

      setupPreviewPanning();
    }

    function preventFileDropNavigation(event) {
      if ([...event.dataTransfer?.types || []].includes("Files")) {
        event.preventDefault();
      }
    }

    function setupPreviewPanning() {
      let isDragging = false;
      let startX = 0;
      let startY = 0;
      let startScrollLeft = 0;
      let startScrollTop = 0;

      els.previewDesk.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.target.closest("input, button, textarea, a")) return;
        isDragging = true;
        startX = event.clientX;
        startY = event.clientY;
        startScrollLeft = els.previewDesk.scrollLeft;
        startScrollTop = els.previewDesk.scrollTop;
        els.previewDesk.classList.add("dragging");
        els.previewDesk.setPointerCapture(event.pointerId);
      });

      els.previewDesk.addEventListener("pointermove", (event) => {
        if (!isDragging) return;
        event.preventDefault();
        els.previewDesk.scrollLeft = startScrollLeft - (event.clientX - startX);
        els.previewDesk.scrollTop = startScrollTop - (event.clientY - startY);
      });

      ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventName) => {
        els.previewDesk.addEventListener(eventName, () => {
          isDragging = false;
          els.previewDesk.classList.remove("dragging");
        });
      });
    }

    function addFiles(fileList) {
      const validTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
      let added = false;

      Array.from(fileList).forEach((file) => {
        if (!validTypes.has(file.type)) return;

        state.photos.push({
          id: makeId(),
          file,
          originalName: file.name,
          imageUrl: URL.createObjectURL(file),
          pointBase: "",
          pointSeq: 1,
          displayNo: "",
          note: "",
          rotation: 0,
          isOverride: false,
          outputCache: {}
        });
        added = true;
      });

      if (added) {
        recalculateNumbering();
        renderAll();
      }
    }

    function makeId() {
      return `photo_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    }

    function recalculateNumbering() {
      const counts = {};

      state.photos.forEach((photo) => {
        const base = photo.pointBase.trim();
        if (!base) {
          photo.pointSeq = 1;
          if (!photo.isOverride) photo.displayNo = "";
          return;
        }

        counts[base] = (counts[base] || 0) + 1;
        photo.pointSeq = counts[base];

        if (!photo.isOverride) {
          photo.displayNo = `${base}-${photo.pointSeq}`;
        }
      });
    }

    function renderAll() {
      renderEditorList();
      renderPrintPreview();
    }

    function revokeOutputCache(photo) {
      Object.values(photo.outputCache || {}).forEach((url) => URL.revokeObjectURL(url));
      photo.outputCache = {};
    }

    function revokePhotoUrls(photo) {
      revokeOutputCache(photo);
      URL.revokeObjectURL(photo.imageUrl);
    }

    function renderEditorList() {
      els.photoCount.textContent = `${state.photos.length} 張`;

      if (state.photos.length === 0) {
        els.editorGrid.innerHTML = '<div class="empty-state">尚未匯入照片</div>';
        return;
      }

      els.editorGrid.innerHTML = state.photos.map((photo, index) => {
        const sizeKB = Math.max(1, Math.round(photo.file.size / 1024));
        return `
          <article class="photo-card" data-id="${photo.id}">
            <div class="sort-col">
              <button class="sort-btn" type="button" data-action="move-up" ${index === 0 ? "disabled" : ""} title="向上移">▲</button>
              <div class="index-badge">${index + 1}</div>
              <button class="sort-btn" type="button" data-action="move-down" ${index === state.photos.length - 1 ? "disabled" : ""} title="向下移">▼</button>
            </div>
            <div class="thumb">
              <img src="${photo.imageUrl}" alt="${escapeAttr(photo.originalName)}" style="transform: rotate(${photo.rotation}deg)">
            </div>
            <div class="photo-form">
              <div class="photo-field">
                <label>基礎點號</label>
                <input class="point-base-input" data-field="pointBase" value="${escapeAttr(photo.pointBase)}" placeholder="例：P001">
              </div>
              <div class="photo-field">
                <label>顯示編號 ${photo.isOverride ? '<span class="override-tag">手動</span>' : ""}</label>
                <input data-field="displayNo" value="${escapeAttr(photo.displayNo)}" placeholder="自動產生：P001-1">
              </div>
              <div class="photo-field wide">
                <label>備註 <span>${sizeKB} KB</span></label>
                <textarea data-field="note" placeholder="可輸入照片備註">${escapeHtml(photo.note)}</textarea>
              </div>
            </div>
            <div class="photo-actions">
              <button class="icon-btn rotate-btn" type="button" data-action="rotate" title="旋轉 90 度">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8Z"/></svg>
                旋轉
              </button>
              <button class="icon-btn delete-btn" type="button" data-action="delete" title="刪除照片">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 7h12v14H6V7Zm3-4h6l1 1h4v2H4V4h4l1-1Z"/></svg>
                刪除
              </button>
            </div>
          </article>
        `;
      }).join("");
    }

    function handleEditorClick(event) {
      const button = event.target.closest("button[data-action]");
      if (!button) return;

      const card = button.closest(".photo-card");
      const id = card?.dataset.id;
      if (!id) return;

      if (button.dataset.action === "move-up") movePhoto(id, -1);
      if (button.dataset.action === "move-down") movePhoto(id, 1);
      if (button.dataset.action === "rotate") rotatePhoto(id);
      if (button.dataset.action === "delete") deletePhoto(id);
    }

    function handleEditorInput(event) {
      const input = event.target.closest("[data-field]");
      const card = input?.closest(".photo-card");
      const photo = state.photos.find((item) => item.id === card?.dataset.id);
      if (!photo) return;

      const field = input.dataset.field;

      if (field === "pointBase") {
        photo.pointBase = input.value;
        if (input.value.trim() === "") {
          photo.isOverride = false;
        }
        recalculateNumbering();
        syncDisplayInputs();
        renderPrintPreview();
      }

      if (field === "displayNo") {
        photo.displayNo = input.value;
        photo.isOverride = input.value.trim() !== "";
        if (!photo.isOverride) recalculateNumbering();
        syncDisplayInputs();
        renderPrintPreview();
      }

      if (field === "note") {
        photo.note = input.value;
        renderPrintPreview();
      }
    }

    function handleEditorKeydown(event) {
      if (event.key !== "Enter" || !event.target.classList.contains("point-base-input")) return;
      event.preventDefault();

      const inputs = Array.from(document.querySelectorAll(".point-base-input"));
      const next = inputs[inputs.indexOf(event.target) + 1];
      if (next) {
        next.focus();
        next.select();
      }
    }

    function syncDisplayInputs() {
      state.photos.forEach((photo) => {
        const card = els.editorGrid.querySelector(`.photo-card[data-id="${photo.id}"]`);
        if (!card) return;

        const displayInput = card.querySelector('[data-field="displayNo"]');
        const displayLabel = displayInput?.previousElementSibling;
        if (displayInput && document.activeElement !== displayInput) {
          displayInput.value = photo.displayNo;
        }
        if (displayLabel) {
          displayLabel.innerHTML = `顯示編號 ${photo.isOverride ? '<span class="override-tag">手動</span>' : ""}`;
        }
      });
    }

    function deletePhoto(id) {
      const index = state.photos.findIndex((photo) => photo.id === id);
      if (index === -1) return;

      revokePhotoUrls(state.photos[index]);
      state.photos.splice(index, 1);
      recalculateNumbering();
      renderAll();
    }

    function movePhoto(id, direction) {
      const index = state.photos.findIndex((photo) => photo.id === id);
      if (index === -1) return;

      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= state.photos.length) return;

      [state.photos[index], state.photos[nextIndex]] = [state.photos[nextIndex], state.photos[index]];
      recalculateNumbering();
      renderAll();

      requestAnimationFrame(() => {
        const card = els.editorGrid.querySelector(`.photo-card[data-id="${id}"]`);
        if (!card) return;
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        card.classList.add("flash");
        setTimeout(() => card.classList.remove("flash"), 600);
      });
    }

    function rotatePhoto(id) {
      const photo = state.photos.find((item) => item.id === id);
      if (!photo) return;

      photo.rotation = (photo.rotation + 90) % 360;

      const card = els.editorGrid.querySelector(`.photo-card[data-id="${id}"]`);
      const img = card?.querySelector(".thumb img");
      if (img) img.style.transform = `rotate(${photo.rotation}deg)`;

      renderPrintPreview();
    }

    function resetNumberingOverrides() {
      state.photos.forEach((photo) => {
        photo.isOverride = false;
      });
      recalculateNumbering();
      renderAll();
    }

    function clearAllPhotos() {
      if (state.photos.length === 0) return;
      if (!confirm("確定要清除全部照片？此動作不會刪除原始檔，只會清空目前清單。")) return;

      state.photos.forEach(revokePhotoUrls);
      state.photos = [];
      renderAll();
    }

    function applyPreset(presetType) {
      suppressRender = true;

      if (presetType === "portrait_standard") {
        setLayoutSetting("paperSize", "A4");
        setLayoutSetting("orientation", "portrait");
        setLayoutSetting("photosPerPage", 4);
        setLayoutSetting("imageFit", "contain");
        setLayoutSetting("outputQuality", "standard");
      }

      if (presetType === "landscape_standard") {
        setLayoutSetting("paperSize", "A4");
        setLayoutSetting("orientation", "landscape");
        setLayoutSetting("photosPerPage", 4);
        setLayoutSetting("imageFit", "contain");
        setLayoutSetting("outputQuality", "standard");
      }

      suppressRender = false;
      renderPrintPreview();
    }

    function setLayoutSetting(key, value) {
      if (key === "photosPerPage") {
        state.projectSettings[key] = Number.parseInt(value, 10);
      } else {
        state.projectSettings[key] = value;
      }

      const group = document.querySelector(`.segmented[data-setting="${key}"]`);
      group?.querySelectorAll("button").forEach((button) => {
        button.classList.toggle("active", button.dataset.value === String(value));
      });

      if (!suppressRender) renderPrintPreview();
    }

    function updateMetaInfo() {
      state.projectMeta.caseName = els.projectCaseName.value.trim();
      state.projectMeta.date = els.projectDate.value;
      renderPrintPreview();
    }

    function changeZoom(value) {
      els.zoomLabel.textContent = `${Math.round(Number(value) * 100)}%`;
      document.querySelectorAll(".preview-page-wrapper").forEach((wrapper) => {
        wrapper.style.zoom = value;
      });
    }

    async function renderPrintPreview() {
      const renderId = ++previewRenderSerial;

      const hasB90 = !!(state.b90Text && state.b90Text.trim());

      if (state.photos.length === 0 && !hasB90) {
        els.previewDesk.innerHTML = '<div class="empty-state">匯入照片或 B90 資料後會在這裡顯示列印預覽</div>';
        return;
      }

      const perPage = Number.parseInt(state.projectSettings.photosPerPage, 10) || 4;
      const pages = [];
      for (let i = 0; i < state.photos.length; i += perPage) {
        pages.push(state.photos.slice(i, i + perPage));
      }

      const totalPagesCount = pages.length + (hasB90 ? 1 : 0);

      els.previewDesk.innerHTML = "";

      for (const [pageIndex, pagePhotos] of pages.entries()) {
        const wrapper = document.createElement("div");
        wrapper.className = "preview-page-wrapper";
        wrapper.style.zoom = els.previewZoom.value;

        const page = document.createElement("div");
        page.className = `page ${state.projectSettings.paperSize.toLowerCase()} ${state.projectSettings.orientation}`;

        const header = document.createElement("div");
        header.className = "page-header";
        header.innerHTML = `
          <div>${escapeHtml(state.projectMeta.caseName || "未輸入案名")}</div>
          <div>頁次：${pageIndex + 1} / ${totalPagesCount}</div>
        `;

        const body = document.createElement("div");
        body.className = "page-body";

        const grid = document.createElement("div");
        grid.className = `print-grid g-${perPage} ${state.projectSettings.orientation}`;

        for (const photo of pagePhotos) {
          const card = document.createElement("div");
          card.className = "print-photo-card";

          const imageBox = document.createElement("div");
          imageBox.className = "print-photo-image";

          const img = document.createElement("img");
          img.src = await getOutputImageUrl(photo);
          if (renderId !== previewRenderSerial) return;
          img.alt = photo.originalName;
          img.dataset.rotation = String(photo.rotation);
          img.style.objectFit = state.projectSettings.imageFit;
          imageBox.appendChild(img);

          const label = document.createElement("div");
          label.className = "print-photo-label";
          label.innerHTML = `
            <div class="print-photo-no">點號：${escapeHtml(photo.displayNo || "未輸入")}</div>
            <div class="print-photo-note" title="${escapeAttr(photo.note)}">備註：${escapeHtml(photo.note || "無")}</div>
          `;

          card.appendChild(imageBox);
          card.appendChild(label);
          grid.appendChild(card);
        }

        body.appendChild(grid);

        const footer = document.createElement("div");
        footer.className = "page-footer";
        footer.textContent = state.projectMeta.date ? `測量日期：${state.projectMeta.date}` : "";

        page.appendChild(header);
        page.appendChild(body);
        page.appendChild(footer);
        wrapper.appendChild(page);
        els.previewDesk.appendChild(wrapper);
      }

      if (hasB90) {
        const wrapper = document.createElement("div");
        wrapper.className = "preview-page-wrapper";
        wrapper.style.zoom = els.previewZoom.value;

        const page = document.createElement("div");
        page.className = `page ${state.projectSettings.paperSize.toLowerCase()} ${state.projectSettings.orientation}`;

        const header = document.createElement("div");
        header.className = "page-header";
        header.innerHTML = `
          <div>${escapeHtml(state.projectMeta.caseName || "未輸入案名")}</div>
          <div>頁次：${totalPagesCount} / ${totalPagesCount}</div>
        `;

        const body = document.createElement("div");
        body.className = "page-body b90-body";
        body.style.cssText = "flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: flex-start; align-items: stretch;";

        const title = document.createElement("div");
        title.className = "b90-title";
        title.style.cssText = "font-size: 16px; font-weight: bold; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; color: var(--text);";
        title.textContent = "協助指界資料";

        const pre = document.createElement("pre");
        pre.className = "b90-pre";
        pre.style.cssText = "flex: 1; min-height: 0; margin: 0; padding: 12px; background: var(--surface-soft); border: 1px solid var(--border); border-radius: 4px; font-family: Consolas, Monaco, 'Courier New', monospace; font-size: 13px; line-height: 1.5; overflow: auto; white-space: pre-wrap; word-break: break-all; color: var(--text);";
        pre.textContent = state.b90Text;

        body.appendChild(title);
        body.appendChild(pre);

        const footer = document.createElement("div");
        footer.className = "page-footer";
        footer.textContent = state.projectMeta.date ? `測量日期：${state.projectMeta.date}` : "";

        page.appendChild(header);
        page.appendChild(body);
        page.appendChild(footer);
        wrapper.appendChild(page);
        els.previewDesk.appendChild(wrapper);
      }

      requestAnimationFrame(fitRotatedPreviewImages);
    }

    async function getOutputImageUrl(photo) {
      const qualityKey = state.projectSettings.outputQuality || "standard";
      const profile = Object.prototype.hasOwnProperty.call(outputQualityProfiles, qualityKey)
        ? outputQualityProfiles[qualityKey]
        : outputQualityProfiles.standard;
      if (!profile) return photo.imageUrl;

      photo.outputCache ||= {};
      if (photo.outputCache[qualityKey]) return photo.outputCache[qualityKey];

      try {
        const img = await loadImage(photo.imageUrl);
        const sourceWidth = img.naturalWidth || img.width;
        const sourceHeight = img.naturalHeight || img.height;
        if (!sourceWidth || !sourceHeight) return photo.imageUrl;

        const scale = Math.min(1, profile.maxEdge / Math.max(sourceWidth, sourceHeight));
        const width = Math.max(1, Math.round(sourceWidth * scale));
        const height = Math.max(1, Math.round(sourceHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d", { alpha: false });
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const blob = await canvasToBlob(canvas, "image/jpeg", profile.jpegQuality);
        const url = URL.createObjectURL(blob);
        photo.outputCache[qualityKey] = url;
        return url;
      } catch (error) {
        console.warn("輸出品質轉換失敗，改用原始照片。", error);
        return photo.imageUrl;
      }
    }

    function loadImage(src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
    }

    function canvasToBlob(canvas, type, quality) {
      return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Canvas export failed."));
        }, type, quality);
      });
    }

    async function waitForPreviewImages() {
      const images = Array.from(document.querySelectorAll(".print-photo-image img"));
      await Promise.all(images.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        });
      }));
    }

    function fitRotatedPreviewImages() {
      document.querySelectorAll(".print-photo-image img").forEach((img) => {
        const rotation = Number.parseInt(img.dataset.rotation || "0", 10);
        if (!rotation) {
          img.style.transform = "";
          return;
        }

        if (rotation === 90 || rotation === 270) {
          const box = img.parentElement;
          const width = box.clientWidth;
          const height = box.clientHeight;
          const scale = width && height ? Math.min(width / height, height / width) : 1;
          img.style.transform = `rotate(${rotation}deg) scale(${scale})`;
          return;
        }

        img.style.transform = `rotate(${rotation}deg)`;
      });
    }

    function openGuideModal() {
      els.guideModal.classList.add("active");
    }

    function closeGuideModal() {
      els.guideModal.classList.remove("active");
    }

    async function triggerPrint() {
      const hasB90 = !!(state.b90Text && state.b90Text.trim());
      if (state.photos.length === 0 && !hasB90) {
        alert("請先匯入照片或 B90 資料再列印。");
        return;
      }

      await renderPrintPreview();
      await waitForPreviewImages();

      let style = document.getElementById("print-page-style");
      if (!style) {
        style = document.createElement("style");
        style.id = "print-page-style";
        document.head.appendChild(style);
      }

      style.textContent = `
        @media print {
          @page {
            size: ${state.projectSettings.paperSize.toUpperCase()} ${state.projectSettings.orientation};
            margin: 0;
          }
        }
      `;

      window.print();
    }

    function exportCSV() {
      if (state.photos.length === 0) {
        alert("沒有照片可匯出。");
        return;
      }

      const rows = [
        ["序號", "檔名", "基礎點號", "顯示編號", "旋轉角度", "備註"],
        ...state.photos.map((photo, index) => [
          index + 1,
          photo.originalName,
          photo.pointBase,
          photo.displayNo,
          photo.rotation,
          photo.note
        ])
      ];

      const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const suffix = state.projectMeta.caseName ? `_${state.projectMeta.caseName}` : "";
      link.href = url;
      link.download = `測量照片清單${suffix}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }

    function csvCell(value) {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    }

    function loadMockData() {
      if (state.photos.length > 0 && !confirm("載入示範照片會清空目前清單，是否繼續？")) return;

      state.photos.forEach(revokePhotoUrls);
      state.photos = [];

      const mockItems = [
        ["IMG_3821_P001.JPG", "#2563eb", "P001", "點位 P001 - 北側"],
        ["IMG_3822_P001.JPG", "#059669", "P001", "點位 P001 - 南側"],
        ["IMG_3823_P002.JPG", "#d97706", "P002", "點位 P002 - 入口"],
        ["IMG_3824_P002.JPG", "#db2777", "P002", "點位 P002 - 周邊"],
        ["IMG_3825_P003.JPG", "#7c3aed", "P003", "點位 P003 - 全景"],
        ["IMG_3826_P003.JPG", "#0891b2", "P003", "點位 P003 - 細部"]
      ];

      mockItems.forEach(([name, color, pointBase, text], index) => {
        const svg = `
          <svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
            <rect width="800" height="600" fill="${color}"/>
            <path d="M0 300h800M400 0v600" stroke="rgba(255,255,255,.24)" stroke-width="4"/>
            <circle cx="400" cy="300" r="126" fill="none" stroke="white" stroke-width="8" stroke-dasharray="12 8"/>
            <path d="M400 130v340M230 300h340" stroke="#ef4444" stroke-width="6"/>
            <circle cx="400" cy="300" r="10" fill="#ef4444"/>
            <rect x="34" y="34" width="350" height="70" rx="8" fill="rgba(15,23,42,.68)"/>
            <text x="52" y="78" font-family="Arial, sans-serif" font-size="24" fill="#fff">LAT 25.0339 N / LON 121.5644 E</text>
            <text x="400" y="516" text-anchor="middle" font-family="Arial, sans-serif" font-size="42" font-weight="700" fill="#fff">${escapeSvg(text)}</text>
            <text x="760" y="56" text-anchor="end" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#fff">${escapeSvg(name)}</text>
          </svg>
        `;
        const blob = new Blob([svg], { type: "image/svg+xml" });
        const file = new File([blob], name, { type: "image/svg+xml" });
        state.photos.push({
          id: makeId(),
          file,
          originalName: name,
          imageUrl: URL.createObjectURL(blob),
          pointBase,
          pointSeq: 1,
          displayNo: "",
          note: `示範照片 ${index + 1}`,
          rotation: 0,
          isOverride: false,
          outputCache: {}
        });
      });

      els.projectCaseName.value = "示範工程測量照片";
      updateMetaInfo();
      recalculateNumbering();
      renderAll();
    }

    function escapeHtml(value) {
      return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    function escapeAttr(value) {
      return escapeHtml(value);
    }

    function escapeSvg(value) {
      return escapeHtml(value);
    }
  